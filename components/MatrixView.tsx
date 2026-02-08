
import React from 'react';
import { SOPData, SOPStep } from '../types';
import { PencilSquareIcon } from '@heroicons/react/24/outline';

interface MatrixViewProps {
  data: SOPData;
  onUpdateStep: (id: string, updates: Partial<SOPStep>) => void;
}

const MatrixView: React.FC<MatrixViewProps> = ({ data, onUpdateStep }) => {
  return (
    <div className="overflow-x-auto border border-slate-300 rounded-xl shadow-sm bg-white print:overflow-visible print:border-none print:shadow-none print:rounded-none">
      <table className="w-full text-[12px] border-collapse min-w-[1200px] print:min-w-0 print:w-full">
        <thead>
          {/* Main Headers */}
          <tr className="bg-slate-100 text-center font-bold">
            <th rowSpan={2} className="border border-slate-300 px-2 py-4 w-12">No</th>
            <th rowSpan={2} className="border border-slate-300 px-4 py-4 w-64 bg-slate-200 uppercase tracking-wider">Uraian Prosedur / Kegiatan</th>
            <th colSpan={data.actors.length} className="border border-slate-300 px-4 py-2 bg-yellow-300">Pelaksana</th>
            <th colSpan={3} className="border border-slate-300 px-4 py-2 bg-cyan-500 text-white">Mutu Baku</th>
            <th rowSpan={2} className="border border-slate-300 px-4 py-4 w-56 bg-emerald-500 text-white">Keterangan</th>
          </tr>
          {/* Sub Headers */}
          <tr className="bg-slate-50 text-center font-bold">
            {data.actors.map((actor, idx) => (
              <th key={idx} className="border border-slate-300 px-2 py-3 bg-yellow-100 min-w-[100px] text-[10px] break-words uppercase">{actor}</th>
            ))}
            <th className="border border-slate-300 px-3 py-3 bg-cyan-100 min-w-[180px]">Persyaratan / Kelengkapan</th>
            <th className="border border-slate-300 px-3 py-3 bg-cyan-100 min-w-[120px]">Waktu</th>
            <th className="border border-slate-300 px-3 py-3 bg-cyan-100 min-w-[150px]">Output</th>
          </tr>
        </thead>
        <tbody>
          {data.steps.map((step) => (
            <tr key={step.id} className="hover:bg-slate-50 transition-colors group">
              <td className="border border-slate-300 text-center py-3 px-2 font-medium bg-slate-50/50">{step.stepNumber}</td>
              <td className="border border-slate-300 p-0 relative">
                <textarea 
                  value={step.activity}
                  onChange={(e) => onUpdateStep(step.id, { activity: e.target.value })}
                  className="w-full h-full min-h-[60px] p-4 font-bold text-slate-800 leading-tight bg-transparent focus:bg-white focus:ring-2 focus:ring-blue-100 outline-none border-none resize-none print:hidden"
                  rows={2}
                />
                <div className="hidden print:block w-full h-full p-2 font-bold text-slate-800 leading-tight whitespace-pre-wrap">{step.activity}</div>
              </td>
              
              {/* Pelaksana Checkmarks - Interactive Selection */}
              {data.actors.map((actor, idx) => (
                <td 
                  key={idx} 
                  className={`border border-slate-300 text-center cursor-pointer transition-colors ${step.responsible === actor ? 'bg-yellow-50/20' : 'hover:bg-yellow-50/10'}`}
                  onClick={() => onUpdateStep(step.id, { responsible: actor })}
                  title={`Klik untuk menugaskan ke ${actor}`}
                >
                  {step.responsible === actor && (
                    <div className="flex justify-center">
                      {step.isDecision ? (
                        <div className="w-5 h-5 rotate-45 border-2 border-amber-600 bg-amber-300 shadow-sm"></div>
                      ) : (
                        <div className="w-5 h-5 bg-blue-600 rounded-sm shadow-sm border border-blue-600"></div>
                      )}
                    </div>
                  )}
                </td>
              ))}

              {/* Mutu Baku Data - Editable Fields */}
              <td className="border border-slate-300 p-0">
                <textarea 
                  value={step.requirements}
                  onChange={(e) => onUpdateStep(step.id, { requirements: e.target.value })}
                  className="w-full h-full min-h-[60px] p-4 text-slate-600 bg-transparent focus:bg-white focus:ring-2 focus:ring-blue-100 outline-none border-none resize-none text-[11px] print:hidden"
                  rows={2}
                />
                <div className="hidden print:block w-full h-full p-2 text-slate-600 text-[11px] whitespace-pre-wrap">{step.requirements}</div>
              </td>
              <td className="border border-slate-300 p-0">
                <input 
                  type="text"
                  value={step.duration}
                  onChange={(e) => onUpdateStep(step.id, { duration: e.target.value })}
                  className="w-full h-full p-3 text-center text-slate-600 font-medium bg-transparent focus:bg-white focus:ring-2 focus:ring-blue-100 outline-none border-none print:hidden"
                />
                <div className="hidden print:block w-full h-full p-2 text-center text-slate-600 font-medium">{step.duration}</div>
              </td>
              <td className="border border-slate-300 p-0">
                <textarea 
                  value={step.output}
                  onChange={(e) => onUpdateStep(step.id, { output: e.target.value })}
                  className="w-full h-full min-h-[60px] p-4 text-slate-700 font-bold bg-transparent focus:bg-white focus:ring-2 focus:ring-blue-100 outline-none border-none resize-none italic text-[11px] print:hidden"
                  rows={2}
                />
                <div className="hidden print:block w-full h-full p-2 text-slate-700 font-bold italic text-[11px] whitespace-pre-wrap">{step.output}</div>
              </td>
              
              {/* Keterangan - Editable Field */}
              <td className="border border-slate-300 p-0">
                <textarea 
                  value={step.description}
                  onChange={(e) => onUpdateStep(step.id, { description: e.target.value })}
                  className="w-full h-full min-h-[60px] p-4 text-slate-500 bg-transparent focus:bg-white focus:ring-2 focus:ring-blue-100 outline-none border-none resize-none text-[10px] print:hidden"
                  rows={2}
                />
                <div className="hidden print:block w-full h-full p-2 text-slate-500 text-[10px] whitespace-pre-wrap">{step.description}</div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="p-5 bg-slate-50 border-t border-slate-200 flex flex-wrap gap-8 text-[11px] no-print items-center">
        <div className="flex items-center gap-2">
          <PencilSquareIcon className="w-4 h-4 text-blue-500" />
          <span className="font-bold text-slate-600 italic">Live Edit: Klik kolom manapun untuk edit langsung. Klik sel pelaksana untuk pindah tugas.</span>
        </div>
        <div className="flex items-center gap-3 ml-auto">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-blue-600 rounded-sm"></div>
            <span className="font-bold text-slate-500 uppercase">Aktivitas</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rotate-45 border border-amber-600 bg-amber-300"></div>
            <span className="font-bold text-slate-500 uppercase">Keputusan</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MatrixView;
