import { useState, useEffect } from 'react';
import { ssasApi } from '../services/ssasApi';
import type { Dimension, Measure } from '../types/ssas.types';
import { ChevronDown, ChevronRight, Hash, Layers, Loader2, Copy, Check } from 'lucide-react';
import { cn } from '../utils/cn';

interface DimensionExplorerProps {
  cubeName: string;
}

export const DimensionExplorer: React.FC<DimensionExplorerProps> = ({ cubeName }) => {
  const [dimensions, setDimensions] = useState<Dimension[]>([]);
  const [measures, setMeasures] = useState<Measure[]>([]);
  const [loading, setLoading] = useState(false);
  const [expandedDims, setExpandedDims] = useState<Set<string>>(new Set());
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    if (cubeName) {
      fetchMetadata();
    }
  }, [cubeName]);

  const fetchMetadata = async () => {
    try {
      setLoading(true);
      const [dims, meas] = await Promise.all([
        ssasApi.getDimensions(cubeName),
        ssasApi.getMeasures(cubeName)
      ]);
      setDimensions(dims);
      setMeasures(meas);
    } catch (err) {
      console.error('Failed to fetch metadata', err);
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text: string, id: string) => {
    const rawName = text.replace(/^\[|\]$/g, '');
    navigator.clipboard.writeText(rawName);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const toggleDim = (dimName: string) => {
    const newExpanded = new Set(expandedDims);
    if (newExpanded.has(dimName)) {
      newExpanded.delete(dimName);
    } else {
      newExpanded.add(dimName);
    }
    setExpandedDims(newExpanded);
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-slate-400">
        <Loader2 className="animate-spin mb-3" size={24} />
        <span className="text-sm font-bold uppercase tracking-widest text-slate-500">Retrieving Metadata...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <h4 className="px-2 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Measures</h4>
        <div className="grid grid-cols-1 gap-1.5">
          {measures.map((measure) => (
            <div 
              key={measure.measure_unique_name}
              className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-slate-50 border border-slate-100/50 transition-none cursor-default"
            >
              <div className="flex items-center gap-3">
                <div className="bg-white p-1.5 rounded-lg shadow-none border border-slate-100 transition-none">
                  <Hash size={14} className="text-slate-400" />
                </div>
                <div className="flex flex-col">
                  <span className="text-xs font-bold text-slate-700">{measure.measure_caption}</span>
                  <span className="text-[9px] text-slate-400 font-mono">{measure.measure_name}</span>
                </div>
              </div>
              <button 
                onClick={() => copyToClipboard(measure.measure_name, measure.measure_unique_name)}
                className="p-1 rounded text-slate-400 transition-none"
                title="Copy technical name"
              >
                {copiedId === measure.measure_unique_name ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        <h4 className="px-2 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Dimensions</h4>
        <div className="space-y-1.5">
          {dimensions.map((dim) => (
            <div key={dim.dimension_unique_name} className="overflow-hidden">
              <div className="flex items-center gap-1">
                <button
                  onClick={() => toggleDim(dim.dimension_name)}
                  className={cn(
                    "flex-1 flex items-center justify-between p-2.5 rounded-xl transition-none border",
                    expandedDims.has(dim.dimension_name) 
                      ? "bg-blue-50/50 border-blue-100 text-blue-700" 
                      : "bg-white border-slate-100 text-slate-600"
                  )}
                >
                  <div className="flex items-center gap-3">
                    <div className={cn(
                      "p-1.5 rounded-lg",
                      expandedDims.has(dim.dimension_name) ? "bg-blue-500 text-white" : "bg-slate-100 text-slate-400"
                    )}>
                      <Layers size={14} />
                    </div>
                    <div className="flex flex-col text-left">
                      <span className="text-xs font-bold">{dim.dimension_caption}</span>
                      <span className="text-[9px] text-slate-400 font-mono">{dim.dimension_name}</span>
                    </div>
                  </div>
                  {expandedDims.has(dim.dimension_name) ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                </button>
                <button 
                  onClick={() => copyToClipboard(dim.dimension_name, dim.dimension_unique_name)}
                  className="p-2 rounded-lg text-slate-400 transition-none h-10 w-10 flex items-center justify-center"
                  title="Copy technical name"
                >
                  {copiedId === dim.dimension_unique_name ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
                </button>
              </div>
              
              {expandedDims.has(dim.dimension_name) && dim.hierarchies && (
                <div className="ml-6 mt-1 space-y-1 py-1 border-l-2 border-blue-100 pl-4 transition-none">
                  {dim.hierarchies.map((hier) => (
                    <div key={hier.hierarchy_unique_name} className="flex flex-col gap-1 p-2 rounded-lg transition-none">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="w-1.5 h-1.5 rounded-full bg-blue-400" />
                          <div className="flex flex-col">
                            <span className="text-[11px] font-bold text-slate-600">{hier.hierarchy_caption}</span>
                            <span className="text-[8px] text-slate-400 font-mono">{hier.hierarchy_name}</span>
                          </div>
                        </div>
                        <button 
                          onClick={() => copyToClipboard(hier.hierarchy_name, hier.hierarchy_unique_name)}
                          className="p-1 rounded text-slate-400 transition-none"
                        >
                          {copiedId === hier.hierarchy_unique_name ? <Check size={10} className="text-emerald-500" /> : <Copy size={10} />}
                        </button>
                      </div>
                      <div className="ml-3.5 flex flex-wrap gap-1">
                        {hier.levels.map(level => (
                          <button 
                            key={level.level_unique_name} 
                            onClick={() => copyToClipboard(level.level_name, level.level_unique_name)}
                            className={cn(
                              "px-1.5 py-0.5 rounded text-[9px] font-medium transition-none",
                              copiedId === level.level_unique_name 
                                ? "bg-emerald-500 text-white" 
                                : "bg-slate-100 text-slate-400"
                            )}
                            title={`Copy level: ${level.level_name}`}
                          >
                            {level.level_caption}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
