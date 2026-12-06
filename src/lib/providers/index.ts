import type { Provider } from "./types";
import { mockProvider } from "./mock";
import { oddsApiProvider } from "./odds-api";

/** Uses live odds when ODDS_API_KEY is set, otherwise realistic sample data. */
export function getProvider(): Provider {
  return process.env.ODDS_API_KEY ? oddsApiProvider : mockProvider;
}
