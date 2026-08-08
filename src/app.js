import { TelegramClient } from "telegram";
import { StringSession } from "telegram/sessions";

const API_ID = 35691381;
const API_HASH = "9fba3224329c8c01ccb6b6c43c613d5d";

let client = null;
const cbs = {};

function show(stepId) {
  document.querySelectorAll("[data-step]").forEach(el => {
    el.classList.toggle("active", el.dataset.step === stepId);
  });
  const idx = { phone: 1, code: 2, password: 2, done: 3 }[stepId] || 1;
  document.querySelectorAll(".step-dot").forEach((dot, i) => {
    dot.classList.toggle("done", i + 1 < idx);
    dot.classList.toggle("current", i + 1 === idx);
  });
}

function setStatus(msg, type) {
  const el = document.getElementById("status");
  el.textContent = msg;
  el.className = "status " + (type || "");
  el.hidden = !msg;
}

function startAuth(phone) {
  client = new TelegramClient(new StringSession(""), API_ID, API_HASH, {
    connectionRetries: 5,
  });

  client
    .start({
      phoneNumber: async () => phone,
      phoneCode: async () => {
        show("code");
        setStatus("Код отправлен в Telegram");
        return new Promise(r => {
          cbs.code = r;
        });
      },
      password: async () => {
        show("password");
        setStatus("Нужен пароль двухфакторной авторизации");
        return new Promise(r => {
          cbs.pw = r;
        });
      },
      onError: err => setStatus(err.message, "error"),
    })
    .then(() => {
      const session = client.session.save();
      document.getElementById("session-out").value = session;
      show("done");
      setStatus("Готово! Скопируй строку ниже и отправь боту.", "ok");
    })
    .catch(err => {
      const msg = err && (err.message || String(err));
      setStatus(msg || "Ошибка авторизации", "error");
      const btn = document.getElementById("btn-phone");
      btn.disabled = false;
      btn.textContent = "Получить код →";
      show("phone");
    });
}

window.addEventListener("DOMContentLoaded", () => {
  const $ = id => document.getElementById(id);

  $("btn-phone").onclick = () => {
    const phone = $("input-phone").value.trim();
    if (!phone) {
      setStatus("Введи номер телефона", "error");
      return;
    }
    $("btn-phone").disabled = true;
    $("btn-phone").innerHTML = '<span class="spin"></span>Подключение…';
    setStatus("Подключаемся к Telegram…");
    startAuth(phone);
  };

  $("input-phone").addEventListener("keydown", e => {
    if (e.key === "Enter") $("btn-phone").click();
  });

  $("btn-code").onclick = () => {
    const code = $("input-code").value.trim();
    if (!code) { setStatus("Введи код", "error"); return; }
    if (cbs.code) { cbs.code(code); cbs.code = null; }
    setStatus("Проверяем код…");
    $("btn-code").disabled = true;
  };

  $("input-code").addEventListener("keydown", e => {
    if (e.key === "Enter") $("btn-code").click();
  });

  $("btn-pw").onclick = () => {
    const pw = $("input-pw").value;
    if (!pw) { setStatus("Введи пароль", "error"); return; }
    if (cbs.pw) { cbs.pw(pw); cbs.pw = null; }
    setStatus("Проверяем пароль…");
    $("btn-pw").disabled = true;
  };

  $("input-pw").addEventListener("keydown", e => {
    if (e.key === "Enter") $("btn-pw").click();
  });

  $("btn-copy").onclick = () => {
    const val = $("session-out").value;
    if (!val) return;
    navigator.clipboard.writeText(val).then(() => {
      const btn = $("btn-copy");
      btn.textContent = "✓ Скопировано!";
      btn.classList.add("copied");
      setTimeout(() => {
        btn.textContent = "Скопировать";
        btn.classList.remove("copied");
      }, 2500);
    });
  };
});
