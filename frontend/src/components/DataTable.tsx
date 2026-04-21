import React from 'react';
import type { QueryResult } from '../types/ssas.types';
import { Table as TableIcon, Download, Search, ChevronLeft, ChevronRight, BarChart2 } from 'lucide-react';
import { cn } from '../utils/cn';

interface DataTableProps {
  result: QueryResult | null;
}

export const DataTable: React.FC<DataTableProps> = ({ result }) => {
  if (!result) {
    return (
      <div className="h-64 flex flex-col items-center justify-center text-slate-400 bg-white border border-slate-200 border-dashed rounded-2xl p-8">
        <TableIcon size={48} strokeWidth={1} className="mb-4 opacity-20" />
        <p className="text-sm font-medium">No data to display. Run a query first.</p>
      </div>
    );
  }

  // Determine alignment for each column based on data type
  const columnAlignments = result.columns.map(col => {
    if (result.rows.length === 0) return 'left';
    const firstValue = result.rows[0][col];
    return typeof firstValue === 'number' ? 'right' : 'left';
  });

  return (
    <div className="space-y-4 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="bg-slate-900 p-1.5 rounded-lg text-white">
            <BarChart2 size={16} />
          </div>
          <h3 className="text-sm font-bold uppercase tracking-widest text-slate-700">Query Results</h3>
          <span className="px-2 py-0.5 bg-slate-100 text-slate-500 rounded text-[10px] font-bold">
            {result.rows.length} Rows
          </span>
        </div>
        
        <div className="flex items-center gap-2 text-primary">
          <button className="p-2 transition-none" title="Download CSV">
            <Download size={18} />
          </button>
          <button className="p-2 transition-none" title="Search results">
            <Search size={18} />
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                {result.columns.map((col, i) => (
                  <th 
                    key={i} 
                    className={cn(
                      "px-6 py-4 text-[11px] font-black uppercase tracking-wider text-slate-500 whitespace-nowrap",
                      columnAlignments[i] === 'right' ? "text-right" : "text-left"
                    )}
                  >
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {result.rows.length > 0 ? (
                result.rows.map((row, i) => (
                  <tr key={i}>
                    {result.columns.map((col, j) => (
                      <td key={j} className={cn(
                        "px-6 py-4 text-sm font-medium text-slate-600 transition-none whitespace-nowrap",
                        columnAlignments[j] === 'right' ? "font-mono text-primary text-right" : "text-left"
                      )}>
                        {typeof row[col] === 'number' 
                          ? new Intl.NumberFormat().format(row[col] as number)
                          : row[col]}
                      </td>
                    ))}
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={result.columns.length} className="px-6 py-12 text-center text-slate-400 italic text-sm">
                    Query returned no records.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="p-4 bg-slate-50/50 border-t border-slate-100 flex items-center justify-between">
          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">
            Showing all records
          </div>
          <div className="flex items-center gap-1">
            <button disabled className="p-1 text-slate-300 cursor-not-allowed">
              <ChevronLeft size={18} />
            </button>
            <div className="bg-white border border-slate-200 px-3 py-1 rounded text-xs font-bold text-primary">1</div>
            <button disabled className="p-1 text-slate-300 cursor-not-allowed">
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
