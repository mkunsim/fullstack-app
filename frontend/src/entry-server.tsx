import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router-dom/server";
import App from "./App";
import type { SafariCar, Tour } from "./types";

type InitialCatalog = {
  tours: Tour[];
  cars: SafariCar[];
};

export function renderPage(url: string, initialCatalog: InitialCatalog): string {
  return renderToString(
    <StaticRouter location={url}>
      <App initialCatalog={initialCatalog} />
    </StaticRouter>,
  );
}
