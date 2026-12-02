// ★ 교사 비밀번호(PIN): 원하는 숫자/영어로 바꾸세요. 교사용 Dashboard에서 입력합니다.
const TEACHER_PIN = "1234";

// 처음 한 번 실행해서 시트(Votes, Answers)를 자동으로 만들고 권한을 허용합니다.
function setup() {
  sh_("Votes");
  sh_("Answers");
}

function sh_(name) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let s = ss.getSheetByName(name);
  if (!s) {
    s = ss.insertSheet(name);
    s.appendRow(name === "Votes" ? ["time", "clientId", "qid", "choice"] : ["time", "id", "clientId", "qid", "text", "public"]);
    s.setFrozenRows(1);
  }
  return s;
}

function out_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

// 질문별 선택지 투표 수 집계 (4초 동안 임시 저장해서 접속자가 많아도 빠르게 응답)
function results_() {
  const cache = CacheService.getScriptCache();
  const hit = cache.get("res");
  if (hit) return JSON.parse(hit);
  const r = {};
  sh_("Votes").getDataRange().getValues().slice(1).forEach(function (v) {
    const q = String(v[2]);
    r[q] = r[q] || {};
    r[q][v[3]] = (r[q][v[3]] || 0) + 1;
  });
  cache.put("res", JSON.stringify(r), 4);
  return r;
}

function answers_() {
  return sh_("Answers").getDataRange().getValues().slice(1).map(function (v) {
    return {
      id: v[1],
      time: Utilities.formatDate(new Date(v[0]), "Asia/Seoul", "HH:mm:ss"),
      qid: String(v[3]),
      text: v[4],
      pub: v[5] === true || v[5] === "TRUE"
    };
  }).reverse();
}

// 읽기 (학생용): 투표 결과, 교사가 공개한 익명 답변
function doGet(e) {
  const a = e.parameter.action;
  if (a === "results") return out_(results_());
  if (a === "public") {
    return out_(answers_().filter(function (x) { return x.pub && x.qid === e.parameter.qid; })
      .map(function (x) { return { text: x.text }; }));
  }
  return out_({ ok: true });
}

// 쓰기: 투표, 자유 의견, 교사 기능
function doPost(e) {
  const d = JSON.parse(e.postData.contents);
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    if (d.action === "vote") {
      const s = sh_("Votes"), v = s.getDataRange().getValues();
      const q = String(d.qid), ch = Number(d.choice);
      let row = 0;
      for (let i = 1; i < v.length; i++) {
        if (v[i][1] === d.cid && String(v[i][2]) === q) { row = i + 1; break; }
      }
      if (row) s.getRange(row, 1, 1, 4).setValues([[new Date(), d.cid, q, ch]]);
      else s.appendRow([new Date(), d.cid, q, ch]);
      CacheService.getScriptCache().remove("res");
      return out_({ ok: true });
    }
    if (d.action === "ask") {
      const t = String(d.text || "").trim().slice(0, 500);
      if (t) sh_("Answers").appendRow([new Date(), Utilities.getUuid(), d.cid, String(d.qid), t, false]);
      return out_({ ok: true });
    }
    // 아래는 교사 전용 (PIN 필요)
    if (d.pin !== TEACHER_PIN) return out_({ error: "pin" });
    if (d.action === "teacher") return out_({ results: results_(), answers: answers_() });
    if (d.action === "setPublic") {
      const s = sh_("Answers"), v = s.getDataRange().getValues();
      for (let i = 1; i < v.length; i++) {
        if (d.all ? String(v[i][3]) === String(d.qid) : v[i][1] === d.id) s.getRange(i + 1, 6).setValue(!!d.pub);
      }
      return out_({ ok: true });
    }
    if (d.action === "delete") {
      const s = sh_("Answers"), v = s.getDataRange().getValues();
      for (let i = 1; i < v.length; i++) {
        if (v[i][1] === d.id) { s.deleteRow(i + 1); break; }
      }
      return out_({ ok: true });
    }
    return out_({ error: "unknown" });
  } finally {
    lock.releaseLock();
  }
}
