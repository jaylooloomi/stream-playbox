/**
 * 大廳網址的唯一來源。大廳搬家只改 LOBBY_URL 這一行；
 * 留空代表本站首頁（跟著各頁的部署路徑走）。
 * HTML 裡寫 %LOBBY%（建置時代入），程式裡呼叫 lobbyUrl(import.meta.env.BASE_URL)。
 * 注意：20 本紙雕童話（games/paper-*）還是寫死 ../../，沒接這個來源。
 */
const LOBBY_URL: string = '';

export const lobbyUrl = (base: string): string => LOBBY_URL || base || '/';
