import { useEffect, useRef, useState } from "react";
import type { InvoiceLine, ViewerPage } from "../types";
import { KIND_LABEL, pageKey } from "../types";

interface Props {
  pages: ViewerPage[];
  pageIndex: number;
  onPageChange: (index: number) => void;
  lines: InvoiceLine[];
  selectedId: number | null;
  onSelectLine: (id: number) => void;
  /** Pages (ViewerPage.key) of the documents matched to the selected line — highlighted in the page strip */
  docPageKeys?: Set<string>;
}

const ZOOMS = [0.75, 1, 1.25, 1.5, 2, 2.5];

export default function DocumentViewer({ pages, pageIndex, onPageChange, lines, selectedId, onSelectLine, docPageKeys }: Props) {
  const [zoomIdx, setZoomIdx] = useState(1);
  const [loadedUrl, setLoadedUrl] = useState("");
  const selectedBoxRef = useRef<HTMLButtonElement>(null);

  const page = pages[pageIndex];
  const pageLines = page ? lines.filter((l) => l.bbox && pageKey(l.batchId, l.pageNo) === page.key) : [];
  const zoom = ZOOMS[zoomIdx];
  const loaded = !!page && loadedUrl === page.url;

  // Kapag may pinili na line, i-scroll ang scan papunta sa row na iyon
  useEffect(() => {
    if (!loaded || !selectedBoxRef.current) return;
    selectedBoxRef.current.scrollIntoView({ block: "center", inline: "nearest", behavior: "smooth" });
  }, [loaded, selectedId, page?.key, zoom]);

  if (!page) {
    return <div className="viewer-empty">No scanned pages for this SOA.</div>;
  }

  const go = (i: number) => onPageChange(Math.min(pages.length - 1, Math.max(0, i)));
  const multiBatch = new Set(pages.map((p) => p.batchId)).size > 1;

  return (
    <div className="viewer">
      <div className="viewer-toolbar">
        <button className="btn-icon" onClick={() => go(pageIndex - 1)} disabled={pageIndex === 0} aria-label="Previous page">‹</button>
        <span className="viewer-pageno">
          Page {pageIndex + 1} of {pages.length}
        </span>
        <button className="btn-icon" onClick={() => go(pageIndex + 1)} disabled={pageIndex === pages.length - 1} aria-label="Next page">›</button>
        {page.kind && <span className={`kind-chip kind-${page.kind}`}>{KIND_LABEL[page.kind]}</span>}
        {page.soaNumber && <span className="viewer-zoom">SOA {page.soaNumber}</span>}
        {multiBatch && <span className="viewer-zoom" title={page.batchLabel}>{page.batchLabel.length > 24 ? `${page.batchLabel.slice(0, 22)}…` : page.batchLabel}</span>}
        <span className="viewer-spacer" />
        <button className="btn-icon" onClick={() => setZoomIdx((z) => Math.max(0, z - 1))} disabled={zoomIdx === 0} aria-label="Zoom out">−</button>
        <span className="viewer-zoom">{Math.round(zoom * 100)}%</span>
        <button className="btn-icon" onClick={() => setZoomIdx((z) => Math.min(ZOOMS.length - 1, z + 1))} disabled={zoomIdx === ZOOMS.length - 1} aria-label="Zoom in">+</button>
      </div>

      <div className="viewer-thumbs" role="tablist" aria-label="Pages">
        {pages.map((p, i) => (
          <button
            key={p.key}
            role="tab"
            aria-selected={i === pageIndex}
            className={`thumb ${i === pageIndex ? "active" : ""} ${p.kind ? `kind-${p.kind}` : ""} ${docPageKeys?.has(p.key) ? "line-doc" : ""}`}
            onClick={() => go(i)}
            title={`${multiBatch ? `${p.batchLabel} · ` : ""}Page ${p.pageNo}${p.kind ? ` · ${KIND_LABEL[p.kind]}` : ""}${p.soaNumber ? ` · SOA ${p.soaNumber}` : ""}${docPageKeys?.has(p.key) ? " · document of the selected line" : ""}`}
          >
            <span className="thumb-no">{i + 1}</span>
            {p.kind && <span className="thumb-kind">{p.kind === "CHARGE_SLIP" ? "CS" : p.kind === "RECEIPT" ? "OR" : p.kind === "OTHER" ? "·" : p.kind}</span>}
          </button>
        ))}
      </div>

      <div className="viewer-scroll">
        <div className="viewer-page" style={{ width: `${zoom * 100}%` }}>
          <img src={page.url} alt={`Scan page ${page.pageNo}`} onLoad={() => setLoadedUrl(page.url)} draggable={false} />
          {loaded &&
            pageLines.map((l) => {
              const b = l.bbox!;
              const selected = l.id === selectedId;
              return (
                <button
                  key={l.id}
                  ref={selected ? selectedBoxRef : undefined}
                  className={`line-box ${selected ? "selected" : ""} ${l.issues.length ? "has-issue" : ""}`}
                  style={{ left: `${b.x * 100}%`, top: `${b.y * 100}%`, width: `${b.w * 100}%`, height: `${b.h * 100}%` }}
                  onClick={() => onSelectLine(l.id)}
                  title={`Line ${l.lineNo ?? ""}: ${l.patientName ?? ""}`}
                  aria-label={`Select line ${l.lineNo ?? ""}, ${l.patientName ?? ""}`}
                >
                  <span className="line-box-tag">{l.lineNo}</span>
                </button>
              );
            })}
        </div>
      </div>
    </div>
  );
}
