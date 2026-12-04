# 우리집 약상자 (MediLog AI) 실행 방법

1. Node.js(LTS 버전) 설치: https://nodejs.org
2. `backend/.env.example`을 복사해 `backend/.env`를 만들고 API 키 입력
3. 터미널 2개 실행:

[터미널 1 - 백엔드]
cd backend
npm install
npx prisma generate
npx prisma migrate dev --name init
npm run dev

[터미널 2 - 프론트엔드]
npm install
npm run dev

4. 브라우저에서 http://localhost:5173 접속
