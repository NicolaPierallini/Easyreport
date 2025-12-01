import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";

export const runtime = "nodejs";

const CSV_DIR = "orders";          // cartella nella root del progetto
const CSV_FILE = "orders.csv";     // nome del file CSV

function getCsvPath() {
  return path.join(process.cwd(), CSV_DIR, CSV_FILE);
}

function ensureCsvExists() {
  const filePath = getCsvPath();
  if (!fs.existsSync(filePath)) {
    // crea un CSV con intestazione se non esiste
    const header = "id,date,sortDate,status,customer,email,event,tickets,amount,channel\n";
    fs.writeFileSync(filePath, header, "utf8");
  }
}

function csvEscape(value: string) {
  return `"${(value ?? "").replace(/"/g, '""')}"`;
}

function parseCsvLine(line: string) {
  // split su ; rispettando campi tra "virgolette"
  const values = line.split(/;(?=(?:[^"]*"[^"]*")*[^"]*$)/).map((v) =>
    v.replace(/^"|"$/g, "").trim()
  );
  return values;
}

function readOrdersFromCsv() {
  const filePath = getCsvPath();

  if (!fs.existsSync(filePath)) return [];

  const csv = fs.readFileSync(filePath, "utf8");
  const lines = csv.trim().split("\n");

  if (lines.length <= 1) return [];

  const header = lines[0].split(";");
  const rows = lines.slice(1);

  return rows.map((line) => {
    const values = parseCsvLine(line);
    const o: Record<string, string> = {};
    header.forEach((h, i) => {
      o[h.trim()] = values[i] ?? "";
    });
    return o;
  });
}

function writeOrdersToCsv(rows: any[]) {
  const header = "id,date,sortDate,status,customer,email,event,tickets,amount,channel";
  const lines = rows.map((r) =>
    [
      csvEscape(r.id),
      csvEscape(r.date),
      csvEscape(r.sortDate),
      csvEscape(r.status),
      csvEscape(r.customer),
      csvEscape(r.email),
      csvEscape(r.event),
      csvEscape(r.tickets),
      csvEscape(r.amount),
      csvEscape(r.channel),
    ].join(";")
  );
 
  const csv = header + "\n" + lines.join("\n") + "\n";

  const filePath = getCsvPath();
  fs.writeFileSync(filePath, csv, "utf8");
}

// GET — restituisce gli ordini
export async function GET() {
  try {
    ensureCsvExists();
    const rows = readOrdersFromCsv();
    return NextResponse.json({ orders: rows }, { status: 200 });
  } catch (err) {
    console.error("Errore GET /api/orders:", err);
    return NextResponse.json(
      { error: "Errore lettura CSV", details: String(err) },
      { status: 500 }
    );
  }
}

// POST — crea nuovo ordine
export async function POST(request: Request) {
  try {
    ensureCsvExists();
    const body = await request.json();

    const rows = readOrdersFromCsv();

    // Calcolo ID progressivo
    let maxId = 0;
    for (const r of rows) {
      const n = parseInt(r.id, 10);
      if (!isNaN(n) && n > maxId) maxId = n;
    }

    const newOrder = {
      id: (maxId + 1).toString(),
      date: body.date,
      sortDate: body.sortDate,
      status: body.status,
      customer: body.customer,
      email: body.email,
      event: body.event,
      tickets: body.tickets.toString(),
      amount: body.amount,
      channel: body.channel,
    };

    rows.push(newOrder);
    writeOrdersToCsv(rows);

    return NextResponse.json({ order: newOrder }, { status: 201 });
  } catch (err) {
    console.error("Errore POST /api/orders:", err);
    return NextResponse.json(
      { error: "Errore scrittura CSV", details: String(err) },
      { status: 500 }
    );
  }
}

// DELETE — cancella ordine per ID
export async function DELETE(request: Request) {
  try {
    ensureCsvExists();
    const body = await request.json();
    const idToDelete = body.id?.toString();

    if (!idToDelete) {
      return NextResponse.json(
        { error: "ID mancante" },
        { status: 400 }
      );
    }

    const rows = readOrdersFromCsv();
    const newRows = rows.filter((r) => r.id !== idToDelete);

    writeOrdersToCsv(newRows);

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (err) {
    console.error("Errore DELETE /api/orders:", err);
    return NextResponse.json(
      { error: "Errore cancellazione CSV", details: String(err) },
      { status: 500 }
    );
  }
}
