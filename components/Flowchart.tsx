
import React, { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import { SOPStep } from '../types';
import { ArrowDownTrayIcon } from '@heroicons/react/24/outline';
import { toPng } from 'html-to-image';

interface FlowchartProps {
  steps: SOPStep[];
}

const Flowchart: React.FC<FlowchartProps> = ({ steps }) => {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!svgRef.current || !steps.length) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    const width = 1000;
    const nodeWidth = 240; 
    const nodeHeight = 90;
    const verticalGap = 100;
    const margin = { top: 60, right: 200, bottom: 60, left: 200 };

    const totalHeight = steps.length * (nodeHeight + verticalGap) + margin.top + margin.bottom;
    
    svg.attr("width", "100%")
       .attr("height", totalHeight)
       .attr("viewBox", `0 0 ${width} ${totalHeight}`)
       .style("max-width", "100%")
       .style("height", "auto");

    const g = svg.append("g")
                 .attr("transform", `translate(${width / 2}, ${margin.top})`);

    // Define Arrow Markers
    const defs = svg.append("defs");
    
    defs.append("marker")
      .attr("id", "arrowhead")
      .attr("viewBox", "0 0 10 10")
      .attr("refX", 9)
      .attr("refY", 5)
      .attr("markerWidth", 6)
      .attr("markerHeight", 6)
      .attr("orient", "auto")
      .append("path")
      .attr("d", "M 0 0 L 10 5 L 0 10 z")
      .attr("fill", "#94a3b8");

    defs.append("marker")
      .attr("id", "arrowhead-red")
      .attr("viewBox", "0 0 10 10")
      .attr("refX", 9)
      .attr("refY", 5)
      .attr("markerWidth", 5)
      .attr("markerHeight", 5)
      .attr("orient", "auto")
      .append("path")
      .attr("d", "M 0 0 L 10 5 L 0 10 z")
      .attr("fill", "#ef4444");

    steps.forEach((step, i) => {
      const y = i * (nodeHeight + verticalGap);
      const isStart = i === 0;
      const isEnd = i === steps.length - 1;

      // Node Group
      const node = g.append("g")
                    .attr("transform", `translate(${-nodeWidth / 2}, ${y})`);

      if (isStart || isEnd) {
        node.append("rect")
            .attr("width", nodeWidth)
            .attr("height", nodeHeight)
            .attr("rx", nodeHeight / 2)
            .attr("fill", isStart ? "#dcfce7" : "#fee2e2")
            .attr("stroke", isStart ? "#22c55e" : "#ef4444")
            .attr("stroke-width", 2);
      } else if (step.isDecision) {
        const dWidth = nodeWidth * 1.2;
        const dHeight = nodeHeight * 1.2;
        const dx = (nodeWidth - dWidth) / 2;
        const dy = (nodeHeight - dHeight) / 2;
        
        node.append("polygon")
            .attr("points", `
                ${nodeWidth/2},${dy} 
                ${dx + dWidth},${nodeHeight/2} 
                ${nodeWidth/2},${dy + dHeight} 
                ${dx},${nodeHeight/2}
            `)
            .attr("fill", "#fffbeb")
            .attr("stroke", "#f59e0b")
            .attr("stroke-width", 2);
      } else {
        node.append("rect")
            .attr("width", nodeWidth)
            .attr("height", nodeHeight)
            .attr("rx", 6)
            .attr("fill", "#f8fafc")
            .attr("stroke", "#3b82f6")
            .attr("stroke-width", 2);
      }

      // Foreign Object for multiline text
      const textPadding = step.isDecision ? 50 : 20;
      const textContainer = node.append("foreignObject")
          .attr("x", textPadding / 2)
          .attr("y", 10)
          .attr("width", nodeWidth - textPadding)
          .attr("height", nodeHeight - 20);

      const textDiv = textContainer.append("xhtml:div")
          .attr("style", `
            width: 100%; height: 100%; display: flex; flex-direction: column;
            justify-content: center; align-items: center; text-align: center;
            font-family: 'Inter', sans-serif; color: #1e293b; line-height: 1.2;
          `);

      textDiv.append("div")
          .attr("style", "font-size: 10px; font-weight: 800; overflow: hidden;")
          .text(step.activity);

      textDiv.append("div")
          .attr("style", "font-size: 8px; color: #64748b; margin-top: 4px; font-weight: 500;")
          .text(step.responsible);

      // Path "Ya" (Vertical)
      if (i < steps.length - 1) {
        g.append("line")
          .attr("x1", 0)
          .attr("y1", y + nodeHeight)
          .attr("x2", 0)
          .attr("y2", y + nodeHeight + verticalGap - 2)
          .attr("stroke", "#94a3b8")
          .attr("stroke-width", 2)
          .attr("marker-end", "url(#arrowhead)");
          
        if (step.isDecision) {
            g.append("text")
             .attr("x", 12)
             .attr("y", y + nodeHeight + (verticalGap / 2))
             .attr("font-size", "10px")
             .attr("font-weight", "800")
             .attr("fill", "#10b981")
             .text("Ya / Sesuai");
        }
      }

      // Path "Tidak" (Branching)
      if (step.isDecision && step.decisionNoTarget) {
        const targetIndex = steps.findIndex(s => s.stepNumber === step.decisionNoTarget);
        if (targetIndex !== -1) {
          const targetY = targetIndex * (nodeHeight + verticalGap) + (nodeHeight / 2);
          const currentY = y + (nodeHeight / 2);
          
          // Logic: Draw line to the right, up/down, and back to target
          const branchX = (nodeWidth * 0.7) + 120;
          const points: [number, number][] = [
            [nodeWidth * 0.7, currentY],
            [branchX, currentY],
            [branchX, targetY],
            [nodeWidth / 2 + 10, targetY]
          ];

          const pathData = d3.line()(points);

          g.append("path")
            .attr("d", pathData || "")
            .attr("fill", "none")
            .attr("stroke", "#ef4444")
            .attr("stroke-width", 2)
            .attr("stroke-dasharray", "5,3")
            .attr("marker-end", "url(#arrowhead-red)");

          g.append("text")
             .attr("x", nodeWidth * 0.7 + 10)
             .attr("y", currentY - 8)
             .attr("font-size", "10px")
             .attr("font-weight", "900")
             .attr("fill", "#ef4444")
             .text("Tidak / Revisi");
        }
      }
    });

    // Start/End Titles
    g.append("text")
     .attr("x", 0)
     .attr("y", -25)
     .attr("text-anchor", "middle")
     .attr("font-size", "14px")
     .attr("font-weight", "900")
     .attr("fill", "#22c55e")
     .text("START");

    const endY = (steps.length - 1) * (nodeHeight + verticalGap) + nodeHeight + 40;
    g.append("text")
     .attr("x", 0)
     .attr("y", endY)
     .attr("text-anchor", "middle")
     .attr("font-size", "14px")
     .attr("font-weight", "900")
     .attr("fill", "#ef4444")
     .text("END");

  }, [steps]);

  const handleDownloadPNG = () => {
    if (!svgRef.current) return;

    // Use html-to-image to handle foreignObject and styles correctly
    toPng(svgRef.current, { backgroundColor: '#ffffff', pixelRatio: 2 })
      .then((dataUrl) => {
        const link = document.createElement('a');
        link.download = 'flowchart_sop.png';
        link.href = dataUrl;
        link.click();
      })
      .catch((err) => {
        console.error('Failed to generate image', err);
        alert('Gagal menyimpan gambar. Pastikan browser Anda mendukung fitur ini.');
      });
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end print:hidden">
        <button 
          onClick={handleDownloadPNG}
          className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-2 px-4 rounded-xl transition-colors text-sm border border-slate-300"
        >
          <ArrowDownTrayIcon className="w-4 h-4" />
          Simpan Sebagai PNG
        </button>
      </div>
      <div className="overflow-x-auto bg-white p-4 md:p-10 rounded-3xl border border-slate-200 shadow-inner flex justify-center min-h-[500px] print:overflow-visible print:border-none print:shadow-none print:rounded-none print:p-0 print:block">
        <div className="w-full max-w-[1000px] print:max-w-none print:w-full print:flex print:justify-center">
          <svg ref={svgRef} className="print:w-auto print:h-auto print:max-w-full print:max-h-[270mm]"></svg>
        </div>
      </div>
    </div>
  );
};

export default Flowchart;
