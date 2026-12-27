import { afterEach, expect, it, vi } from "vitest";
import {
  ballot,
  channelName,
  chatLine,
  choice,
  poll,
  twitchChat,
} from "./audience.js";

afterEach(() => vi.useRealTimers());
const options = [
  { title: "鳳凰花田" },
  { title: "冰晶湖" },
  { title: "火楓林" },
];

it("accepts deliberate votes and ignores ordinary chat", () => {
  for (const text of ["2", "２", " !2 ", "冰晶湖", "2\u{E0000}"])
    expect(choice(text, options)).toBe(1);
  for (const text of ["", "0", "4", "22", "我要 2", "2222"])
    expect(choice(text, options)).toBe(-1);
});
it("reads channel names, links and chat lines", () => {
  expect(channelName("https://www.twitch.tv/Some_One?x=1")).toBe("some_one");
  expect(channelName("@abc")).toBe("abc");
  expect(channelName("a b")).toBeNull();
  expect(chatLine(":amy!amy@amy.tmi.twitch.tv PRIVMSG #c :1")).toEqual({
    user: "amy",
    text: "1",
  });
  expect(chatLine(":tmi.twitch.tv 001 x :Welcome")).toBeNull();
});
it("counts one changeable vote per viewer and never invents a winner", () => {
  const p = poll(10, 5);
  p.tick(2, () => options);
  expect(p.phase).toBe("vote");
  expect(p.tick(10, () => options)).toBeNull();
  expect(p.phase).toBe("vote");
  p.vote("amy", "1");
  p.vote("amy", "3");
  p.vote("bo", "3");
  p.add(0);
  expect(p.counts).toEqual([1, 0, 2]);
  expect(p.tick(10, () => options)).toBe(options[2]);
  expect(p.vote("late", "1")).toBe(false);
  expect(p.tick(99, () => options)).toBeNull();
  p.done();
  p.tick(5, () => options);
  expect(p.counts).toEqual([0, 0, 0]);
});
it("offers only missing scenery and rotates the choices", () => {
  expect(ballot([1, 3, 4, 5], 0)).toEqual([1, 3, 4]);
  expect(ballot([1, 3, 4, 5], 1)).toEqual([3, 4, 5]);
  expect(ballot([4], 7)).toEqual([4]);
  expect(ballot([], 2)).toEqual([]);
});
it("joins anonymously, answers pings, reconnects and stops on request", () => {
  vi.useFakeTimers();
  const sockets = [],
    states = [],
    chat = [];
  class Socket {
    sent = [];
    constructor() {
      sockets.push(this);
    }
    send(text) {
      this.sent.push(text);
    }
    close() {
      this.onclose();
    }
  }
  const stop = twitchChat(
    "valley",
    (m) => chat.push(m),
    (s) => states.push(s),
    Socket,
  );
  sockets[0].onopen();
  expect(sockets[0].sent).toEqual([
    expect.stringMatching(/^NICK justinfan\d+$/),
    "JOIN #valley",
  ]);
  sockets[0].onmessage({
    data: ":x 366 a #valley :End\r\nPING :t\r\n:amy!a@b PRIVMSG #valley :2\r\n",
  });
  expect(sockets[0].sent.at(-1)).toBe("PONG :t");
  expect(chat).toEqual([{ user: "amy", text: "2" }]);
  sockets[0].onclose();
  vi.advanceTimersByTime(1500);
  expect(sockets).toHaveLength(2);
  stop();
  vi.advanceTimersByTime(60000);
  expect(sockets).toHaveLength(2);
  expect(states).toEqual(["connecting", "online", "offline", "connecting"]);
});
