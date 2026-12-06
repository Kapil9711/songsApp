import chart from "./chart.json";
import romance from "./romance.json";
import party from "./party.json";
import chill from "./chill.json";
import sad from "./sad.json";
import era1960s from "./1960s.json";
import era1970s from "./1970s.json";
import era1980s from "./1980s.json";
import era1990s from "./1990s.json";
import era2000s from "./2000s.json";

export const PRELOADED_RADIO_STATIONS: Record<string, any[]> = {
  chart,
  romance,
  party,
  chill,
  sad,
  "1960s": era1960s,
  "1970s": era1970s,
  "1980s": era1980s,
  "1990s": era1990s,
  "2000s": era2000s,
};
