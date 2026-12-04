# 구글 플레이 스토어(Google Play) 출시 가이드

1. **웹앱 PWA 확인:** 현재 버전에는 `public/manifest.json`과 `public/sw.js`가 포함되어 있어 안드로이드 앱 패키징(TWA)이 가능합니다.
2. **안드로이드 앱(.aab) 변환 (Bubblewrap):**
   - `npm install -g @bubblewrap/cli`
   - `bubblewrap init --manifest https://two5806010-kimyewon-1.onrender.com/manifest.json`
   - `bubblewrap build` 실행 시 Play Store 업로드용 `app-release-bundle.aab` 파일이 생성됩니다.
3. **Google Play Console 건강 앱(Health Apps) 선언:**
   - 카테고리: `의료` 또는 `건강/운동`
   - 건강 기능 선언: `약물 및 치료 관리(Medication & treatment management)` 체크
   - 개인정보처리방침 URL: 앱 내 `마이 > 의료법 고지 · 개인정보처리방침`과 동일한 웹페이지 URL 등록
