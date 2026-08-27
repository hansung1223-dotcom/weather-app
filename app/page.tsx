"use client";

import { useEffect, useState, FormEvent } from "react";

type CurrentWeather = {
  city: string;
  country: string;
  temp: number;
  icon: string;
  description: string;
};

type DaySummary = {
  min: number;
  max: number;
  icon: string;
  description: string;
} | null;

type WeatherResponse = {
  current: CurrentWeather;
  today: DaySummary;
  tomorrow: DaySummary;
};

function iconUrl(icon: string) {
  return `https://openweathermap.org/img/wn/${icon}@2x.png`;
}

export default function Home() {
  const [data, setData] = useState<WeatherResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  // 서버(Route Handler)의 /api/weather 응답을 공통으로 처리한다.
  // (내 위치로 조회하든, 검색으로 조회하든 이후 처리는 동일하다)
  async function loadFromApi(url: string) {
    try {
      const res = await fetch(url);
      const json = await res.json();

      if (!res.ok) {
        setError(json.error ?? "날씨 정보를 가져오지 못했어요.");
        setLoading(false);
        return;
      }

      setData(json as WeatherResponse);
      setLoading(false);
    } catch (e) {
      setError("네트워크 오류로 날씨 정보를 가져오지 못했어요.");
      setLoading(false);
    }
  }

  // 브라우저 위치 정보(Geolocation)로 조회 — "내 위치" 버튼 / 첫 진입 시 사용
  function loadWeather() {
    setLoading(true);
    setError(null);
    setData(null);

    if (!navigator.geolocation) {
      setError("이 브라우저는 위치 정보 기능을 지원하지 않아요.");
      setLoading(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        // 브라우저는 위도/경도만 서버(Route Handler)로 보낸다.
        // 실제 OpenWeather API 키는 서버 쪽 코드(app/api/weather/route.ts)에만 있다.
        loadFromApi(`/api/weather?lat=${latitude}&lon=${longitude}`);
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          setError("위치 정보 접근 권한이 거부되었어요. 검색창으로 지역을 찾아보세요.");
        } else {
          setError("현재 위치를 가져오지 못했어요. 검색창으로 지역을 찾아보세요.");
        }
        setLoading(false);
      }
    );
  }

  // 검색창에 입력한 도시/국가 이름으로 조회
  function handleSearchSubmit(e: FormEvent) {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;

    setLoading(true);
    setError(null);
    setData(null);
    // 검색어(q)도 브라우저가 아닌 서버로 보내서, 서버가 대신 Geocoding + 날씨 조회를 처리한다.
    loadFromApi(`/api/weather?q=${encodeURIComponent(q)}`);
  }

  useEffect(() => {
    loadWeather();
  }, []);

  return (
    <main className="card">
      {/* 나라/도시 검색 */}
      <form className="search-form" onSubmit={handleSearchSubmit}>
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="도시 또는 국가 검색 (예: Seoul, France)"
        />
        <button type="submit">검색</button>
      </form>
      <button type="button" className="locate-btn" onClick={loadWeather}>
        📍 내 위치로 보기
      </button>

      {loading && <p className="state">불러오는 중... ⏳</p>}

      {!loading && error && (
        <div className="state">
          <p className="error-text">{error}</p>
          <button className="retry-btn" onClick={loadWeather}>
            다시 시도
          </button>
        </div>
      )}

      {!loading && !error && data && (
        <>
          {/* 지역 / 기온 / 아이콘을 크게 표시 */}
          <p className="location">
            {data.current.city}
            {data.current.country ? `, ${data.current.country}` : ""}
          </p>
          <img
            className="big-icon"
            src={iconUrl(data.current.icon)}
            alt={data.current.description}
          />
          <p className="big-temp">{data.current.temp}°C</p>
          <p className="description">{data.current.description}</p>

          {/* 오늘 / 내일 예보 */}
          <div className="forecast-row">
            <div className="forecast-card">
              <p className="forecast-label">오늘</p>
              {data.today ? (
                <>
                  <img
                    className="forecast-icon"
                    src={iconUrl(data.today.icon)}
                    alt={data.today.description}
                  />
                  <p className="forecast-temp">
                    <span className="max">{data.today.max}°</span>{" "}
                    <span className="min">{data.today.min}°</span>
                  </p>
                </>
              ) : (
                <p className="forecast-temp">정보 없음</p>
              )}
            </div>

            <div className="forecast-card">
              <p className="forecast-label">내일</p>
              {data.tomorrow ? (
                <>
                  <img
                    className="forecast-icon"
                    src={iconUrl(data.tomorrow.icon)}
                    alt={data.tomorrow.description}
                  />
                  <p className="forecast-temp">
                    <span className="max">{data.tomorrow.max}°</span>{" "}
                    <span className="min">{data.tomorrow.min}°</span>
                  </p>
                </>
              ) : (
                <p className="forecast-temp">정보 없음</p>
              )}
            </div>
          </div>
        </>
      )}
    </main>
  );
}
