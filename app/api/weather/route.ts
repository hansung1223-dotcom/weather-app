import { NextRequest, NextResponse } from "next/server";

// ===== 이 파일은 서버에서만 실행되는 "Route Handler"입니다 =====
// 브라우저(클라이언트)는 이 파일의 코드를 절대 볼 수 없습니다.
// 그래서 OpenWeather API 키(WEATHER_API_KEY)를 여기서 다뤄도
// 브라우저 개발자 도구 등으로는 키 값이 노출되지 않습니다.

type ForecastItem = {
  dt: number;
  main: { temp: number };
  weather: { icon: string; description: string }[];
};

type DaySummary = {
  min: number;
  max: number;
  icon: string;
  description: string;
} | null;

// 예보 목록 중 특정 날짜에 해당하는 항목들로 최저/최고 기온과
// 대표 날씨 아이콘(낮 12시에 가장 가까운 항목 기준)을 계산한다.
function summarizeDay(items: ForecastItem[] | undefined): DaySummary {
  if (!items || items.length === 0) return null;

  const temps = items.map((item) => item.main.temp);
  const min = Math.round(Math.min(...temps));
  const max = Math.round(Math.max(...temps));

  const closestToNoon = items.reduce((closest, item) => {
    const hour = new Date(item.dt * 1000).getUTCHours();
    const closestHour = new Date(closest.dt * 1000).getUTCHours();
    return Math.abs(hour - 12) < Math.abs(closestHour - 12) ? item : closest;
  }, items[0]);

  return {
    min,
    max,
    icon: closestToNoon.weather[0].icon,
    description: closestToNoon.weather[0].description,
  };
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  let lat = searchParams.get("lat");
  let lon = searchParams.get("lon");
  const query = searchParams.get("q"); // 검색창에 입력한 도시/국가 이름

  if ((!lat || !lon) && !query) {
    return NextResponse.json(
      { error: "위도(lat, lon) 또는 검색어(q) 중 하나가 필요합니다." },
      { status: 400 }
    );
  }

  // .env.local에 저장한 값은 process.env로 서버에서만 읽을 수 있다.
  const apiKey = process.env.WEATHER_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          "서버에 WEATHER_API_KEY가 설정되어 있지 않습니다. .env.local 파일을 확인해주세요.",
      },
      { status: 500 }
    );
  }

  try {
    // 검색어(q)가 있으면 Geocoding API로 먼저 위도/경도를 알아낸다.
    // (이 요청도 서버에서만 일어나므로 브라우저는 키를 알 수 없다)
    if (!lat || !lon) {
      const geoRes = await fetch(
        `https://api.openweathermap.org/geo/1.0/direct?q=${encodeURIComponent(
          query as string
        )}&limit=1&appid=${apiKey}`
      );

      if (!geoRes.ok) {
        return NextResponse.json(
          { error: `검색 중 오류가 발생했어요. (에러 코드: ${geoRes.status})` },
          { status: geoRes.status }
        );
      }

      const geoData = await geoRes.json();
      if (!geoData || geoData.length === 0) {
        return NextResponse.json(
          { error: `"${query}"에 대한 검색 결과가 없어요. 다른 이름으로 검색해보세요.` },
          { status: 404 }
        );
      }

      lat = String(geoData[0].lat);
      lon = String(geoData[0].lon);
    }

    // 1) 현재 날씨 + 2) 5일치 3시간 간격 예보를 동시에 요청한다.
    const [currentRes, forecastRes] = await Promise.all([
      fetch(
        `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${apiKey}&units=metric&lang=kr`
      ),
      fetch(
        `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&appid=${apiKey}&units=metric&lang=kr`
      ),
    ]);

    if (!currentRes.ok) {
      return NextResponse.json(
        { error: `현재 날씨 조회에 실패했어요. (에러 코드: ${currentRes.status})` },
        { status: currentRes.status }
      );
    }
    if (!forecastRes.ok) {
      return NextResponse.json(
        { error: `날씨 예보 조회에 실패했어요. (에러 코드: ${forecastRes.status})` },
        { status: forecastRes.status }
      );
    }

    const currentData = await currentRes.json();
    const forecastData = await forecastRes.json();

    const current = {
      city: currentData.name as string,
      country: (currentData.sys?.country as string) ?? "",
      temp: Math.round(currentData.main.temp),
      icon: currentData.weather[0].icon as string,
      description: currentData.weather[0].description as string,
    };

    // OpenWeather 5일 예보는 "현재 시각부터 5일치"를 3시간 간격으로 준다.
    // 도시의 시간대(timezone, 초 단위 offset)를 더해 "그 지역 기준 날짜"로 묶는다.
    const timezoneOffsetSec: number = forecastData.city?.timezone ?? 0;
    const list = forecastData.list as ForecastItem[];

    const groupsByDate = new Map<string, ForecastItem[]>();
    for (const item of list) {
      const localMs = (item.dt + timezoneOffsetSec) * 1000;
      const dateKey = new Date(localMs).toISOString().slice(0, 10); // "YYYY-MM-DD"
      if (!groupsByDate.has(dateKey)) groupsByDate.set(dateKey, []);
      groupsByDate.get(dateKey)!.push(item);
    }

    const sortedDateKeys = [...groupsByDate.keys()].sort();
    const today = summarizeDay(groupsByDate.get(sortedDateKeys[0]));
    const tomorrow = summarizeDay(groupsByDate.get(sortedDateKeys[1]));

    return NextResponse.json({ current, today, tomorrow });
  } catch (err) {
    return NextResponse.json(
      { error: "날씨 데이터를 가져오는 중 오류가 발생했어요." },
      { status: 500 }
    );
  }
}
