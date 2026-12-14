/* 스트레스방 — shared room websocket client */
window.Net = (function () {
  'use strict';

  let ws = null;
  let url = '';
  let room = 'main';
  let name = '';
  let wanted = false;
  let retry = 0;
  let retryTimer = null;
  let pingTimer = null;
  const handlers = {};

  function emit(type, data) {
    (handlers[type] || []).forEach((fn) => {
      try {
        fn(data);
      } catch (e) {
        console.error(e);
      }
    });
  }

  function on(type, fn) {
    (handlers[type] = handlers[type] || []).push(fn);
  }

  function raw(obj) {
    if (ws && ws.readyState === WebSocket.OPEN) {
      try {
        ws.send(JSON.stringify(obj));
        return true;
      } catch (e) {}
    }
    return false;
  }

  function open() {
    if (!wanted) return;
    clearTimeout(retryTimer);
    const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
    url = `${proto}//${location.host}/ws`;
    try {
      ws = new WebSocket(url);
    } catch (e) {
      scheduleRetry();
      return;
    }

    ws.onopen = () => {
      retry = 0;
      emit('open', {});
      raw({ t: 'join', room, name });
      clearInterval(pingTimer);
      pingTimer = setInterval(() => raw({ t: 'ping' }), 25000);
    };

    ws.onmessage = (ev) => {
      let msg;
      try {
        msg = JSON.parse(ev.data);
      } catch (e) {
        return;
      }
      if (!msg || !msg.t) return;
      emit(msg.t, msg);
    };

    ws.onclose = () => {
      clearInterval(pingTimer);
      emit('close', {});
      scheduleRetry();
    };

    ws.onerror = () => {
      try {
        ws.close();
      } catch (e) {}
    };
  }

  function scheduleRetry() {
    if (!wanted) return;
    retry = Math.min(retry + 1, 8);
    const wait = Math.min(12000, 700 * Math.pow(1.6, retry));
    clearTimeout(retryTimer);
    retryTimer = setTimeout(open, wait);
  }

  function connect(opts) {
    room = (opts && opts.room) || 'main';
    name = (opts && opts.name) || '';
    wanted = true;
    open();
  }

  function rename(next) {
    name = next;
    raw({ t: 'rename', name });
  }

  function hit(x, y, w) {
    return raw({ t: 'hit', x, y, w });
  }

  function broke(item, w, tag) {
    return raw({ t: 'break', item, w, tag });
  }

  function joinRoom(nextRoom, nextName) {
    room = nextRoom || room;
    if (nextName) name = nextName;
    wanted = true;
    retry = 0;
    if (ws) {
      try {
        ws.onclose = null;
        ws.close();
      } catch (e) {}
      ws = null;
    }
    open();
  }

  return {
    connect,
    joinRoom,
    rename,
    hit,
    broke,
    on,
    isOpen: () => !!ws && ws.readyState === WebSocket.OPEN,
    setRoom(r) {
      room = r;
    },
  };
})();
