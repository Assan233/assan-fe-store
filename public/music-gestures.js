// 在同域代理的播放器页面内运行，直接调用当前页面的播放控件。
{
  const controls = ".flex.h-14.w-full.items-center.justify-between";
  const selectors = {
    previous: `${controls} button:nth-of-type(2)`,
    toggle: `${controls} button:nth-of-type(3)`,
    next: `${controls} button:nth-of-type(4)`,
    like: `button[type="button"][aria-label="收藏"][title="收藏"]`,
  };
  const playbackSelectors = ["previous", "toggle", "next"];

  const labels = {
    previous: "上一首",
    toggle: "播放 / 暂停",
    next: "下一首",
    like: "收藏 / 取消收藏",
    delete: "删除歌曲",
  };
  const symbols = {
    previous: "⏮",
    toggle: "⏯",
    next: "⏭",
    like: "♥",
    delete: "✕",
  };
  let toast;
  let toastTimer;
  let toastRemoveTimer;
  let zone;
  let previewItem;
  const setPreview = (action) => {
    const item = action && zone?.querySelector(`[data-action="${action}"]`);
    if (previewItem === item) return;
    previewItem?.classList.remove("assan-gesture-item-preview");
    previewItem = item;
    previewItem?.classList.add("assan-gesture-item-preview");
  };
  const showToast = (action, remote, { message, error = false, persistent = false } = {}) => {
    clearTimeout(toastTimer);
    clearTimeout(toastRemoveTimer);
    if (!toast?.isConnected) {
      toast = document.createElement("div");
      toast.className = "assan-remote-toast";
      toast.setAttribute("role", "status");
      toast.setAttribute("aria-live", "polite");
      toast.innerHTML =
        '<span class="assan-toast-symbol" aria-hidden="true"></span>' +
        '<span class="assan-toast-copy"><small></small><strong></strong></span>';
      document.body.append(toast);
    }
    toast.dataset.action = error ? "delete-error" : action;
    toast.setAttribute("role", error ? "alert" : "status");
    toast.setAttribute("aria-live", error ? "assertive" : "polite");
    toast.querySelector(".assan-toast-symbol").textContent = error ? "!" : symbols[action];
    toast.querySelector("small").textContent = remote ? "远程控制" : "本地操作";
    toast.querySelector("strong").textContent = message ?? labels[action];
    toast.classList.remove("assan-remote-toast-visible");
    requestAnimationFrame(() => {
      if (toast?.isConnected) toast.classList.add("assan-remote-toast-visible");
    });
    if (!persistent) {
      toastTimer = setTimeout(() => {
        toast.classList.remove("assan-remote-toast-visible");
        toastRemoveTimer = setTimeout(() => toast.remove(), 260);
      }, error ? 6000 : 2400);
    }
  };
  // 与飞牛音乐当前客户端的 authx 算法保持一致；这些常量来自公开的播放器代码，
  // 并非用户凭据。music-token 仍由浏览器 Cookie 经同域代理发送。
  const musicSignaturePrefix = "NDzZTVxnRKP8Z0jXg1VAMonaG8akvh";
  const musicApiKey = "6D5602D4-A342-4799-A0F0-BB795E7167D0";
  const md5 = (text) => {
    const input = new TextEncoder().encode(text);
    const length = Math.ceil((input.length + 9) / 64) * 64;
    const bytes = new Uint8Array(length);
    bytes.set(input);
    bytes[input.length] = 128;
    const view = new DataView(bytes.buffer);
    view.setUint32(length - 8, (input.length * 8) >>> 0, true);
    view.setUint32(length - 4, Math.floor(input.length / 0x20000000), true);
    const shifts = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21];
    const constants = Array.from({ length: 64 }, (_, i) =>
      Math.floor(Math.abs(Math.sin(i + 1)) * 0x100000000),
    );
    const state = [0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476];
    for (let offset = 0; offset < length; offset += 64) {
      let [a, b, c, d] = state;
      for (let i = 0; i < 64; i++) {
        let f, g, shift;
        if (i < 16) {
          f = (b & c) | (~b & d);
          g = i;
          shift = shifts[i % 4];
        } else if (i < 32) {
          f = (d & b) | (~d & c);
          g = (5 * i + 1) % 16;
          shift = shifts[4 + (i % 4)];
        } else if (i < 48) {
          f = b ^ c ^ d;
          g = (3 * i + 5) % 16;
          shift = shifts[8 + (i % 4)];
        } else {
          f = c ^ (b | ~d);
          g = (7 * i) % 16;
          shift = shifts[12 + (i % 4)];
        }
        const sum =
          (a + f + constants[i] + view.getUint32(offset + g * 4, true)) | 0;
        const rotated = (sum << shift) | (sum >>> (32 - shift));
        [a, b, c, d] = [d, (b + rotated) | 0, b, c];
      }
      state[0] = (state[0] + a) | 0;
      state[1] = (state[1] + b) | 0;
      state[2] = (state[2] + c) | 0;
      state[3] = (state[3] + d) | 0;
    }
    return state
      .map((word) =>
        Array.from({ length: 4 }, (_, i) =>
          ((word >>> (i * 8)) & 255).toString(16).padStart(2, "0"),
        ).join(""),
      )
      .join("");
  };
  const musicAuthx = (path, payload) => {
    const nonce = String(Math.floor(Math.random() * 900000) + 100000);
    const timestamp = String(Date.now());
    const digest = md5(payload);
    const sign = md5(
      [musicSignaturePrefix, path, nonce, timestamp, digest, musicApiKey].join(
        "_",
      ),
    );
    return `nonce=${nonce}&timestamp=${timestamp}&sign=${sign}`;
  };
  const musicRequest = async (path, options = {}) => {
    const method = options.method ?? "GET";
    const payload =
      method === "GET"
        ? new URLSearchParams(new URL(path, location.origin).search).toString()
        : options.body;
    const response = await fetch(path, {
      ...options,
      credentials: "same-origin",
      cache: "no-store",
      headers: {
        ...options.headers,
        authx: musicAuthx(new URL(path, location.origin).pathname, payload),
      },
    });
    if (!response.ok) throw new Error(`音乐接口返回 ${response.status}`);
    const result = await response.json();
    if (result?.code !== 0) throw new Error(result?.msg || "音乐接口操作失败");
    return result.data;
  };
  let deleting = false;
  let pageHidden = false;
  let pendingDelete;
  const cancelPendingDelete = () => {
    if (!pendingDelete) return;
    clearTimeout(pendingDelete.timer);
    clearInterval(pendingDelete.countdownTimer);
    const restoreFocus = pendingDelete.toast.contains(document.activeElement);
    pendingDelete.toast.remove();
    if (restoreFocus) zone?.focus();
    pendingDelete.resolve(false);
    pendingDelete = undefined;
  };
  const waitForDelete = (remote) =>
    new Promise((resolve) => {
      const toast = document.createElement("div");
      toast.className = "assan-delete-pending";
      toast.setAttribute("role", "status");
      toast.setAttribute("aria-live", "polite");
      toast.addEventListener("click", cancelPendingDelete);
      const cancel = document.createElement("button");
      cancel.type = "button";
      cancel.className = "assan-delete-cancel";
      cancel.textContent = "取消";
      cancel.setAttribute("aria-label", "取消删除歌曲");
      const message = document.createElement("div");
      message.className = "assan-delete-message";
      const description = document.createElement("span");
      description.textContent = `${remote ? "远程控制" : "本地操作"}：即将永久删除歌曲`;
      const countdown = document.createElement("strong");
      countdown.className = "assan-delete-countdown";
      countdown.setAttribute("role", "timer");
      countdown.setAttribute("aria-live", "off");
      const deadline = Date.now() + 3000;
      const updateCountdown = () => {
        countdown.textContent = `剩余 ${Math.max(0, Math.ceil((deadline - Date.now()) / 1000))} 秒`;
      };
      updateCountdown();
      message.append(description, countdown);
      toast.append(cancel, message);
      document.body.append(toast);
      if (document.activeElement === zone) cancel.focus();
      pendingDelete = {
        toast,
        resolve,
        timer: setTimeout(() => {
          clearInterval(pendingDelete.countdownTimer);
          const restoreFocus = toast.contains(document.activeElement);
          toast.remove();
          if (restoreFocus) zone?.focus();
          pendingDelete = undefined;
          resolve(true);
        }, 3000),
        countdownTimer: setInterval(updateCountdown, 250),
      };
    });
  const activate = async (action, remote = false) => {
    if (action === "delete") {
      if (deleting || location.pathname === "/music/login") return false;
      deleting = true;
      try {
        const history = await musicRequest(
          "/music/api/v1/play-history/list?page=1&size=1",
        );
        const guid = history?.list?.[0]?.guid;
        if (typeof guid !== "string" || !/^[a-zA-Z0-9_-]+$/.test(guid))
          throw new Error("未找到最近播放的歌曲，请确认播放记录");
        if (pageHidden || location.pathname === "/music/login") return false;
        if (
          !(await waitForDelete(remote)) ||
          pageHidden ||
          location.pathname === "/music/login"
        )
          return false;
        showToast(action, remote, { message: "正在删除歌曲…", persistent: true });
        const body = JSON.stringify({
          folderPaths: [],
          isPermanent: true,
          trackGUIDs: [guid],
        });
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 12000);
        try {
          await musicRequest("/music/api/v1/folder-view/delete", {
            method: "POST",
            body,
            signal: controller.signal,
            headers: { "Content-Type": "application/json" },
          });
        } finally {
          clearTimeout(timeout);
        }
        document.querySelector(selectors.next)?.click();
        showToast(action, remote);
        return true;
      } catch (error) {
        console.error("删除歌曲失败", error);
        if (!pageHidden) {
          const reason = error?.name === "AbortError"
            ? "请求超时，无法确认删除结果，请先查看歌曲列表"
            : error instanceof Error ? error.message : "请求失败，请检查网络";
          showToast(action, remote, {
            message: `${error?.name === "AbortError" ? "删除结果未确认" : "删除失败"}：${reason.slice(0, 80)}`,
            error: true,
          });
        }
        return false;
      } finally {
        deleting = false;
      }
    }
    const button = document.querySelector(selectors[action]);
    if (!button) return false;
    button.click();
    showToast(action, remote);
    return true;
  };
  // Poll only while the player's controls exist. The server removes a command
  // when it returns it, so there is deliberately no client acknowledgement.
  let polling = false;
  const poll = async () => {
    if (
      polling ||
      deleting ||
      location.pathname === "/music/login" ||
      !playbackSelectors.every((action) =>
        document.querySelector(selectors[action]),
      )
    )
      return;
    polling = true;
    try {
      const response = await fetch("/api/v1/music/commands/next", {
        credentials: "same-origin",
        cache: "no-store",
      });
      if (response.ok) {
        const { data } = await response.json();
        if (data.action === "delete" || Object.hasOwn(selectors, data.action))
          await activate(data.action, true);
      }
    } catch {
      /* A later poll can resume when connectivity returns. */
    } finally {
      polling = false;
    }
  };
  let pollTimer = setInterval(() => {
    void poll();
  }, 2000);
  window.addEventListener("pagehide", () => {
    pageHidden = true;
    clearInterval(pollTimer);
    cancelPendingDelete();
  });
  window.addEventListener("pageshow", () => {
    if (!pageHidden) return;
    pageHidden = false;
    pollTimer = setInterval(() => {
      void poll();
    }, 2000);
  });
  const mobile = matchMedia("(hover: none) and (pointer: coarse)");
  let scheduled = false;

  // Delegate to the upstream minimize action, including its fullscreen cleanup.
  const mountClose = () => {
    document.querySelectorAll('[data-now-playing-shell="true"]').forEach((shell) => {
      if (shell.querySelector('.assan-player-close')) return;
      const original = shell.querySelector('[data-now-playing-corner-control="top-left"] button');
      if (!original) return;
      const close = document.createElement('button');
      close.type = 'button';
      close.className = 'assan-player-close';
      close.textContent = '↓ 收起播控';
      close.setAttribute('aria-label', '关闭播控页，返回音乐库');
      close.addEventListener('click', () => {
        shell.querySelector('[data-now-playing-corner-control="top-left"] button')?.click();
      });
      shell.append(close);
    });
  };

  const placeZone = () => {
    const layout = document.querySelector('[data-now-playing-presentation="player"] [style*="--music-player-now-playing-player-gap:"]');
    const parent = layout || document.body;
    if (zone && zone.parentElement !== parent) parent.append(zone);
  };

  const mount = () => {
    scheduled = false;
    mountClose();
    const ready =
      mobile.matches &&
      location.pathname !== "/music/login" &&
      playbackSelectors.every((action) =>
        document.querySelector(selectors[action]),
      );
    if (!ready) {
      setPreview();
      zone?.remove();
      zone = undefined;
      return;
    }
    if (zone?.isConnected) {
      placeZone();
      return;
    }
    if (!document.body) return;

    zone = document.createElement("div");
    zone.className = "assan-gesture-zone";
    zone.setAttribute("role", "group");
    zone.setAttribute("tabindex", "0");
    zone.setAttribute(
      "aria-label",
      "音乐手势控制区：上划上一首，下划下一首，右划收藏或取消收藏，左划删除歌曲，双击播放或暂停；键盘可用方向键、空格键和回车键",
    );
    const icon = (content) =>
      `<svg class="assan-gesture-icon" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${content}</svg>`;
    zone.innerHTML =
      '<span class="assan-gesture-heading" aria-hidden="true"><small>TOUCH & PLAY</small>音乐，随手而动<svg viewBox="0 0 200 96" class="assan-gesture-art" fill="none"><defs><radialGradient id="assan-mint-orb" cx=".3" cy=".2" r=".85"><stop stop-color="#b9ffe4"/><stop offset=".55" stop-color="#66d5bf"/><stop offset="1" stop-color="#279d91"/></radialGradient><linearGradient id="assan-mint-glass" x2="1" y2="1"><stop stop-color="#ffffff" stop-opacity=".75"/><stop offset="1" stop-color="#f9ffcf" stop-opacity=".35"/></linearGradient></defs><ellipse cx="104" cy="86" rx="62" ry="6" fill="#207b6a" opacity=".16"/><circle cx="42" cy="47" r="26" fill="url(#assan-mint-orb)"/><circle cx="151" cy="24" r="19" fill="url(#assan-mint-orb)"/><rect x="50" y="22" width="112" height="57" rx="13" fill="url(#assan-mint-glass)" stroke="#fff" stroke-opacity=".85"/><path d="M51 61h110v5a12 12 0 0 1-12 12H63a12 12 0 0 1-12-12z" fill="#238d75" opacity=".75"/><path d="M73 45v5m9-12v19m9-24v28m9-20v12m9-17v22m9-16v10" stroke="#226e60" stroke-width="4" stroke-linecap="round"/><circle cx="163" cy="65" r="19" fill="url(#assan-mint-orb)"/><path d="m159 57 11 8-11 7z" fill="#efffdc"/><circle cx="90" cy="14" r="8" fill="url(#assan-mint-orb)"/></svg></span>' +
      `<span class="assan-gesture-item" data-action="previous" aria-hidden="true">${icon('<path d="m17 34 15-16 15 16H37v13H27V34Z" fill="currentColor" fill-opacity=".16"/><path d="M32 46V19m-12 12 12-12 12 12M22 12h20"/>')}<strong>上一首</strong><small>上划</small></span>` +
      `<span class="assan-gesture-item" data-action="delete" aria-hidden="true">${icon('<path d="m23 23 2 24h14l2-24Z" fill="currentColor" fill-opacity=".16"/><path d="M20 23h24M27 23v-5h10v5M23 23l2 24h14l2-24M29 30v10m6-10v10"/>')}<strong>删除</strong><small>← 左划</small></span>` +
      '<span class="assan-gesture-disc" aria-hidden="true"><span class="assan-gesture-disc-content"><svg class="assan-gesture-disc-symbol" viewBox="0 0 48 48" fill="none"><path d="m19 13 17 11-17 11V13Z" fill="currentColor"/></svg><span class="assan-gesture-disc-label">播放 / 暂停</span><small>双击面板</small></span></span>' +
      `<span class="assan-gesture-item" data-action="like" aria-hidden="true">${icon('<path d="M32 47S15 37 15 26c0-10 12-13 17-4 5-9 17-6 17 4 0 11-17 21-17 21Z" fill="currentColor" fill-opacity=".18"/><path d="M22 27c0-3 2-4 4-4" stroke="#fff"/>')}<strong>收藏</strong><small>右划 →</small></span>` +
      `<span class="assan-gesture-item" data-action="next" aria-hidden="true">${icon('<path d="m17 30 15 16 15-16H37V17H27v13Z" fill="currentColor" fill-opacity=".16"/><path d="M32 18v27M20 33l12 12 12-12M22 52h20"/>')}<strong>下一首</strong><small>下划</small></span>`;

    let start;
    let lastTap = 0;
    let lastX = 0;
    let lastY = 0;
    zone.addEventListener(
      "touchstart",
      (event) => {
        setPreview();
        if (event.touches.length !== 1) {
          start = undefined;
          lastTap = 0;
          return;
        }
        const touch = event.changedTouches[0];
        start = {
          id: touch.identifier,
          x: touch.clientX,
          y: touch.clientY,
          time: Date.now(),
        };
      },
      { passive: true },
    );
    zone.addEventListener(
      "touchmove",
      (event) => {
        if (!start || event.touches.length !== 1 || event.touches[0].identifier !== start.id) {
          setPreview();
          return;
        }
        const dx = event.touches[0].clientX - start.x;
        const dy = event.touches[0].clientY - start.y;
        if (Math.abs(dy) >= 18 && Math.abs(dy) > Math.abs(dx) * 1.5)
          setPreview(dy < 0 ? "previous" : "next");
        else if (Math.abs(dx) >= 18 && Math.abs(dx) > Math.abs(dy) * 1.5)
          setPreview(dx < 0 ? "delete" : "like");
        else setPreview();
      },
      { passive: true },
    );
    zone.addEventListener(
      "touchend",
      (event) => {
        setPreview();
        if (
          !start ||
          event.touches.length ||
          event.changedTouches.length !== 1 ||
          event.changedTouches[0].identifier !== start.id
        ) {
          start = undefined;
          return;
        }
        const touch = event.changedTouches[0];
        const dx = touch.clientX - start.x;
        const dy = touch.clientY - start.y;
        const now = Date.now();
        if (Math.abs(dy) >= 48 && Math.abs(dy) > Math.abs(dx) * 1.5) {
          void activate(dy < 0 ? "previous" : "next");
          lastTap = 0;
          event.preventDefault();
        } else if (Math.abs(dx) >= 48 && Math.abs(dx) > Math.abs(dy) * 1.5) {
          void activate(dx < 0 ? "delete" : "like");
          lastTap = 0;
          event.preventDefault();
        } else if (
          Math.abs(dx) < 20 &&
          Math.abs(dy) < 20 &&
          now - start.time < 350
        ) {
          if (
            now - lastTap < 350 &&
            Math.hypot(touch.clientX - lastX, touch.clientY - lastY) < 48
          ) {
            void activate("toggle");
            lastTap = 0;
            event.preventDefault();
          } else {
            lastTap = now;
            lastX = touch.clientX;
            lastY = touch.clientY;
          }
        } else lastTap = 0;
        start = undefined;
      },
      { passive: false },
    );
    zone.addEventListener("touchcancel", () => {
      setPreview();
      start = undefined;
      lastTap = 0;
    });
    zone.addEventListener("keydown", (event) => {
      const action = {
        ArrowUp: "previous",
        ArrowDown: "next",
        ArrowLeft: "delete",
        ArrowRight: "like",
        " ": "toggle",
        Enter: "toggle",
      }[event.key];
      if (action) {
        event.preventDefault();
        void activate(action);
      }
    });
    placeZone();
  };

  const scheduleMount = () => {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(mount);
  };
  new MutationObserver(scheduleMount).observe(document.documentElement, {
    childList: true,
    subtree: true,
  });
  mobile.addEventListener("change", scheduleMount);
  scheduleMount();
}
