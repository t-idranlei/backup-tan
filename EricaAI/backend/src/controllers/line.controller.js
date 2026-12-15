import prisma from "../db.js";

export async function updateLineRemarks(req, res, next) {
  try {
    const { lineId } = req.params;
    const { remarks } = req.body;

    const updatedLine = await prisma.invoiceLine.update({
      where: { id: Number(lineId) },
      data: { remarks },
    });

    res.json({ success: true, line: updatedLine });
  } catch (error) {
    next(error);
  }
}