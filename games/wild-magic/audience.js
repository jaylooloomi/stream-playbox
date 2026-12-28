import { tr } from "./lang.js";
// Viewer votes, independent of the renderer. Names are used only to keep one
// vote per person during the current poll. They are never shown or stored.
export function channelName(input) {
  const name = input
    .trim()
    .toLowerCase()
    .replace(/^(?:https?:\/\/)?(?:www\.|m\.)?twitch\.tv\//, "")
    .replace(/^[@#]/, "")
    .split(/[/?#]/)[0];
  return /^\w{3,25}$/.test(name) ? name : null;
}

export function chatLine(line) {
  const match = /^(?:@\S+ )?:(\w+)!\S+ PRIVMSG #\S+ :(.*)$/.exec(line);
  return match ? { user: match[1], text: match[2] } : null;
}

// The whole message must be the option, so normal chat never votes.
export function choice(text, options) {
  const word = text
    .normalize("NFKC")
    .replace(/[\u{E0000}-\u{E007F}\u200B-\u200D]/gu, "")
    .trim()
    .replace(/^!/, "");
  if (/^[1-9]$/.test(word) && +word <= options.length) return +word - 1;
  return options.findIndex(
    ({ title }) =>
      title === word || tr(title).toLowerCase() === word.toLowerCase(),
  );
}

// Offer only what this valley lacks. Every poll makes progress, even if chat
// always picks the same number, and the last kind becomes a group cast.
export function ballot(missing, turn, size = 3) {
  return missing
    .map((_, i) => missing[(turn + i) % missing.length])
    .slice(0, size);
}

export function poll(seconds = 20, rest = 7) {
  let phase = "rest",
    left = 2,
    options = [],
    voters = new Map(),
    manual = [],
    turn = 0;
  function counts() {
    const result = options.map((_, i) => manual[i]);
    for (const vote of voters.values()) result[vote]++;
    return result;
  }
  return {
    get phase() {
      return phase;
    },
    get options() {
      return options;
    },
    get left() {
      return Math.max(0, left);
    },
    get fraction() {
      return phase === "vote" ? Math.max(0, left / seconds) : 0;
    },
    get counts() {
      return counts();
    },
    vote(user, text) {
      if (phase !== "vote") return false;
      const index = choice(text, options);
      if (index < 0) return false;
      voters.set(user, index);
      return true;
    },
    // The host can tally any platform, or a show of hands, by tapping.
    add(index) {
      if (phase === "vote" && index in manual) manual[index]++;
    },
    // Returns the winner exactly once. Silence extends the poll instead of
    // letting the game pretend that somebody chose.
    tick(dt, nextOptions) {
      if (phase === "act") return null;
      left -= dt;
      if (left > 0) return null;
      if (phase === "rest") {
        options = nextOptions(turn++);
        if (!options.length) return null;
        voters = new Map();
        manual = options.map(() => 0);
        phase = "vote";
        left = seconds;
        return null;
      }
      const totals = counts();
      const most = Math.max(...totals);
      if (!most) {
        left = seconds;
        return null;
      }
      phase = "act";
      return options[totals.indexOf(most)];
    },
    done() {
      phase = "rest";
      left = rest;
      voters.clear();
    },
    reset() {
      phase = "rest";
      left = 2;
      options = [];
      voters.clear();
    },
  };
}

// Anonymous, read-only chat. It needs no login and cannot send messages.
export function twitchChat(channel, onMessage, onStatus, Socket = WebSocket) {
  let socket,
    timer,
    retry = 0,
    closed = false;
  function open() {
    onStatus("connecting");
    socket = new Socket("wss://irc-ws.chat.twitch.tv:443");
    socket.onopen = () => {
      socket.send("NICK justinfan" + Math.floor(10000 + Math.random() * 80000));
      socket.send("JOIN #" + channel);
    };
    socket.onmessage = ({ data }) => {
      for (const line of String(data).split("\r\n")) {
        if (line.startsWith("PING")) socket.send(line.replace("PING", "PONG"));
        else if (/^:\S+ 366 /.test(line)) {
          retry = 0;
          onStatus("online");
        } else {
          const message = chatLine(line);
          if (message) onMessage(message);
        }
      }
    };
    socket.onclose = () => {
      if (closed) return;
      onStatus("offline");
      timer = setTimeout(open, Math.min(30000, 1500 * 2 ** retry++));
    };
  }
  open();
  return () => {
    closed = true;
    clearTimeout(timer);
    socket.close();
  };
}
