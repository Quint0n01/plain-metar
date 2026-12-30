import { createServer } from "node:http";

const reports: Record<string, { name: string; rawOb: string }> = {
  FAOR: {
    name: "Johannesburg/Tambo Intl, NP, ZA",
    rawOb:
      "METAR FAOR 291600Z 31009KT 9999 // SCT040 23/17 Q1024 TEMPO TL1730 TSRA RMK TEST",
  },
  ENGM: {
    name: "Oslo/Gardermoen Arpt, AK, NO",
    rawOb: "METAR ENGM 291550Z 17003KT 110V210 CAVOK M02/M05 Q0992 NOSIG",
  },
};

createServer((request, response) => {
  const url = new URL(request.url ?? "/", "http://localhost");
  const station = url.searchParams.get("ids") ?? "";
  const report = reports[station];

  if (station === "DOWN") {
    response.writeHead(500).end();
  } else if (report) {
    response.setHeader("Content-Type", "application/json");
    response.end(JSON.stringify([report]));
  } else {
    response.writeHead(204).end();
  }
}).listen(3101);
