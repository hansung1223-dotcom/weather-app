# 오늘의 날씨 (서버 버전)

내 위치의 현재 날씨(지역·기온·아이콘)와 오늘·내일 예보를 보여주는 Next.js 앱입니다.
OpenWeather API 키는 서버(Route Handler)에서만 사용하고, 브라우저에는 절대 노출되지 않습니다.

## 실행 전 준비물

- [Node.js](https://nodejs.org) 18 버전 이상 (이 프로젝트를 실행하려면 반드시 설치되어 있어야 합니다)
- OpenWeather API 키 ([openweathermap.org](https://openweathermap.org/api)에서 무료 발급, 발급 후 활성화까지 몇 분~2시간 걸릴 수 있음)

## 실행 방법

```bash
# 1) 이 폴더로 이동
cd 06_날씨_서버

# 2) 패키지 설치
npm install

# 3) 환경변수 파일 만들기
copy .env.local.example .env.local
```

`.env.local` 파일을 열어 `WEATHER_API_KEY=` 뒤에 발급받은 키를 붙여넣습니다.

```env
WEATHER_API_KEY=발급받은_실제_키
```

```bash
# 4) 개발 서버 실행
npm run dev
```

브라우저에서 `http://localhost:3000` 을 열면 됩니다. 위치 정보 접근을 허용하면 날씨가 표시됩니다.

## API 키가 안전한 이유

- `.env.local`은 서버(Node.js)에서만 읽히는 파일이고, `.gitignore`에도 등록돼 있어 Git/GitHub에 올라가지 않습니다.
- 브라우저(클라이언트) 코드인 `app/page.tsx`는 API 키를 전혀 모릅니다. 위도·경도만 우리 서버(`/api/weather`)로 보냅니다.
- 실제 OpenWeather 요청은 서버 코드인 `app/api/weather/route.ts`(Route Handler)에서만 일어나며, 여기서 `process.env.WEATHER_API_KEY`로 키를 읽어 사용합니다. 이 코드는 브라우저로 전달되지 않으므로 개발자 도구로도 키를 볼 수 없습니다.

## 파일 구조

```
06_날씨_서버/
├── app/
│   ├── api/weather/route.ts   # 서버 전용 API (Route Handler) — 키는 여기서만 사용
│   ├── page.tsx                # 화면 — 위치를 가져와 /api/weather를 호출하고 결과를 표시
│   ├── layout.tsx              # 공통 레이아웃, 페이지 제목
│   └── globals.css             # 스타일
├── .env.local.example          # 환경변수 예시 파일 (복사해서 .env.local로 사용)
├── .gitignore                  # .env.local 등 GitHub에 올리면 안 되는 파일 제외
├── package.json
├── next.config.mjs
└── tsconfig.json
```

## 참고: 이 세션에서는 실행 테스트를 하지 못했습니다

이 프로젝트를 작성한 PC에는 Node.js가 설치되어 있지 않아 `npm install` / `npm run dev`로 직접 실행해 확인하지 못했습니다.
Node.js를 설치한 뒤 위 실행 방법대로 진행하면 됩니다.
