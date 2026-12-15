import { Router } from "express";
import prisma from "../db.js";
import { Parser } from "json2csv";
import * as XLSX from "xlsx";

const router = Router();

// GET /api/export/:soaId?format=json|csv|xlsx
router.get("/:soaId", async (req, res, next) => {
  try {
    const soaId = Number(req.params.soaId);
    const format = (req.query.format || "json").toLowerCase();

    const soa = await prisma.soa.findUnique({
      where: { id: soaId },
      include: { lines: { orderBy: [{ batchId: "asc" }, { lineNo: "asc" }, { id: "asc" }] } },
    });

    if (!soa) {
      return res.status(404).json({ success: false, error: "SOA not found" });
    }

    const day = (d) => (d ? d.toISOString().split("T")[0] : "");
    const money = (v) => (v === null || v === undefined ? "" : Number(v));
    // Isang column bawat money column ng SOA (hal. Exam/Proc, Supplies, Medicines, PF Amount)
    const breakdownCols = Array.isArray(soa.columns) && soa.columns.length
      ? soa.columns
      : [...new Set(soa.lines.flatMap((l) => (l.breakdown || []).map((c) => c.label)))];
    const rows = soa.lines.map((l, i) => {
      const parts = new Map((l.breakdown || []).map((c) => [c.label, c.amount]));
      return {
        SOA_Number: soa.soaNumber,
        Provider: soa.provider || "",
        Payor_HMO: soa.payorHmo || "",
        Line_No: l.lineNo ?? i + 1,
        SOA_Row: l.sourceRowNo ?? "",
        Claim_Type: l.lineType || "",
        Page_No: l.pageNo ?? "",
        Patient_Name: l.patientName || "",
        Registry_No: l.registryNo || "",
        Invoice_No: l.invoiceNo || "",
        Admission_Date: day(l.admissionDate),
        Discharge_Date: day(l.dischargeDate),
        Department: l.department || "",
        Doctor: l.doctorName || "",
        ...Object.fromEntries(breakdownCols.map((c) => [c, money(parts.get(c))])),
        Hosp_Bill: money(l.hospBill),
        PF_Bill: money(l.pfBill),
        Row_Total: money(l.rowTotal),
        Amount_Due: Number(l.amountDue),
      };
    });

    if (format === "csv") {
      const parser = new Parser({ fields: Object.keys(rows[0] || {}) });
      const csv = parser.parse(rows);
      res.header("Content-Type", "text/csv");
      res.attachment(`SOA_${soa.soaNumber}.csv`);
      return res.send(csv);
    }

    if (format === "xlsx") {
      const ws = XLSX.utils.json_to_sheet(rows);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "InvoiceLines");
      const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });
      res.header(
        "Content-Type",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
      );
      res.attachment(`SOA_${soa.soaNumber}.xlsx`);
      return res.send(buf);
    }

    res.json({
      success: true,
      soa: {
        id: soa.id,
        soaNumber: soa.soaNumber,
        provider: soa.provider,
        payorHmo: soa.payorHmo,
        soaTotal: Number(soa.soaTotal),
        linesTotal: Number(soa.linesTotal),
        invoiceLines: soa.invoiceLines,
        status: soa.status,
      },
      lines: rows,
    });
  } catch (e) {
    next(e);
  }
});

export default router;