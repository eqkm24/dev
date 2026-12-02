'use strict';

// Firebase 콘솔 → 프로젝트 설정 → 내 앱(웹 앱) → "SDK 설정 및 구성"의 firebaseConfig 값을 붙여넣으세요.
// 이 값들은 브라우저에 공개되는 값이라 커밋해도 괜찮아요. (서비스 계정 키 *.json 은 절대 커밋 금지)
// 아래가 YOUR_... 로 남아 있으면 동기화는 꺼진 상태로 동작하고, 데이터는 이 기기에만 저장돼요.
const FIREBASE_CONFIG = {
  apiKey: 'YOUR_API_KEY',
  authDomain: 'YOUR_PROJECT_ID.firebaseapp.com',
  projectId: 'YOUR_PROJECT_ID',
  storageBucket: 'YOUR_PROJECT_ID.firebasestorage.app',
  messagingSenderId: 'YOUR_SENDER_ID',
  appId: 'YOUR_APP_ID',
};
