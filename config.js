/* ===== 교사가 수정하는 설정 파일 (index.html, dashboard.html이 함께 사용) ===== */

// ★ 1) 여기에 Google Apps Script "웹 앱 URL"을 따옴표 안에 붙여넣으세요.
//    예: "https://script.google.com/macros/s/AKfycb.../exec"
const SCRIPT_URL = "https://script.google.com/macros/s/AKfycbxlr7kWoanlxRK16_gh9zt6WiG2fKYYkupIAl7lKkcbbpKrGPy16iIEFhg8g9E2zA8I/exec";

// 2) HOT TAKES question (1 question)
const HOT = [
  { id: "hot1", q: "Is it easy to forgive someone?", o: ["Yes, it is easy", "No, it is hard", "It depends"] }
];

// 3) ASK ME! question (1 question)
const ASK = [
  { id: "ask1", q: "What makes someone a good friend?" }
];
