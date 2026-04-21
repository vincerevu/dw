import { useState, useEffect, useMemo } from 'react';
import { ssasApi } from '../services/ssasApi';
import type { QueryResult, MDXFilter, Dimension, Measure, Member } from '../types/ssas.types';
import { Play, Loader2, Layers, Check, ChevronDown } from 'lucide-react';
import { cn } from '../utils/cn';

interface OLAPControlsProps {
  cubeName: string;
  onResult: (result: QueryResult) => void;
}

const OPERATIONS = [
  { id: 'slice', label: 'Slice', desc: 'Lọc dữ liệu theo một chiều duy nhất.' },
  { id: 'pivot', label: 'Pivot', desc: 'Xoay các trục của dữ liệu.' },
  { id: 'rollup', label: 'Roll-up', desc: 'Tổng hợp dữ liệu lên phân cấp cao hơn.' },
  { id: 'drilldown', label: 'Drill-down', desc: 'Chi tiết hóa dữ liệu xuống các phân cấp thấp hơn.' },
  { id: 'dice', label: 'Dice', desc: 'Lọc dữ liệu theo nhiều chiều khác nhau.' },
] as const;

export const OLAPControls: React.FC<OLAPControlsProps> = ({ cubeName, onResult }) => {
  const [operation, setOperation] = useState<typeof OPERATIONS[number]['id']>('slice');
  const [loading, setLoading] = useState(false);
  const [metaLoading, setMetaLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [dimensions, setDimensions] = useState<Dimension[]>([]);
  const [measuresList, setMeasuresList] = useState<Measure[]>([]);
  const [selectedMeasures, setSelectedMeasures] = useState<string[]>([]);
  
  // Selection state
  const [dimension, setDimension] = useState<string>('');
  const [hierarchy, setHierarchy] = useState<string>('');
  const [level, setLevel] = useState<string>('');
  
  const [member, setMember] = useState<string>('');
  const [rowDimension, setRowDimension] = useState<string>('');
  const [rowHierarchy, setRowHierarchy] = useState<string>('');
  const [rowLevel, setRowLevel] = useState<string>('');
  
  const [columnDimension, setColumnDimension] = useState<string>('');
  const [columnHierarchy, setColumnHierarchy] = useState<string>('');
  const [columnLevel, setColumnLevel] = useState<string>('');

  const [sliceDimension, setSliceDimension] = useState<string>('');
  const [sliceHierarchy, setSliceHierarchy] = useState<string>('');
  const [sliceLevel, setSliceLevel] = useState<string>('');
  const [availableMembers, setAvailableMembers] = useState<Member[]>([]);
  const [isMembersLoading, setIsMembersLoading] = useState<boolean>(false);
  
  // New state for cascading selection (e.g. Year -> Month)
  const [parentMembers, setParentMembers] = useState<Member[]>([]);
  const [selectedParentMember, setSelectedParentMember] = useState<string>('');
  const [isParentLoading, setIsParentLoading] = useState(false);

  const [sliceMember, setSliceMember] = useState<string>('');
  const [filters, setFilters] = useState<string>('');

  const [previewMDX, setPreviewMDX] = useState<string>('');
  const [isPreviewLoading, setIsPreviewLoading] = useState(false);

  useEffect(() => {
    if (cubeName) fetchCubeMetadata();
  }, [cubeName]);

  const fetchCubeMetadata = async () => {
    try {
      setMetaLoading(true);
      const structure = await ssasApi.getCubeStructure(cubeName);
      setDimensions(structure.dimensions);
      setMeasuresList(structure.measures);
      if (structure.measures.length > 0) setSelectedMeasures([structure.measures[0].measure_name]);
    } catch (err) {
      console.error('Failed to fetch cube structure', err);
    } finally {
      setMetaLoading(false);
    }
  };

  const currentDim = useMemo(() => dimensions.find(d => d.dimension_name === dimension), [dimensions, dimension]);
  const rowDim = useMemo(() => dimensions.find(d => d.dimension_name === rowDimension), [dimensions, rowDimension]);
  const colDim = useMemo(() => dimensions.find(d => d.dimension_name === columnDimension), [dimensions, columnDimension]);
  const sDim = useMemo(() => dimensions.find(d => d.dimension_name === sliceDimension), [dimensions, sliceDimension]);
  
  const sliceHierModel = useMemo(() => sDim?.hierarchies.find(h => h.hierarchy_name === sliceHierarchy), [sDim, sliceHierarchy]);

  // Combined member fetcher
  useEffect(() => {
    const fetchMembers = async () => {
      if (!cubeName || !sliceHierarchy || !sliceLevel || sliceLevel === "") {
        setAvailableMembers([]);
        return;
      }

      const sliceHierModel = sDim?.hierarchies.find(h => h.hierarchy_name === sliceHierarchy);
      const isTimeDim = sliceDimension.toLowerCase().includes('thoi gian') || sliceDimension.toLowerCase().includes('time');
      
      // Normalize level name for comparison
      const normalizedLevel = sliceLevel.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

      // Special handling for Time Dimension: Year -> Month/Quarter
      if (isTimeDim && (normalizedLevel === 'thang' || normalizedLevel === 'quy' || normalizedLevel === 'month' || normalizedLevel === 'quarter') && !selectedParentMember) {
        setIsParentLoading(true);
        try {
          // Find Year level (normalized)
          const yearLevel = sliceHierModel?.levels.find(l => {
             const n = l.level_name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
             return n === 'nam' || n === 'year';
          });
          if (yearLevel) {
            const years = await ssasApi.getMembers(cubeName, yearLevel.level_unique_name);
            setParentMembers(years);
          }
        } catch (err) { console.error(err); }
        finally { setIsParentLoading(false); }
        setAvailableMembers([]);
        return;
      }

      const levelUniqueName = sliceHierModel?.levels.find(l => l.level_name === sliceLevel)?.level_unique_name;
      if (cubeName && levelUniqueName) {
        setIsMembersLoading(true);
        try {
          let data: Member[] = [];
          if (isTimeDim && selectedParentMember && (normalizedLevel === 'thang' || normalizedLevel === 'quy' || normalizedLevel === 'month' || normalizedLevel === 'quarter')) {
            // Fetch children of selected parent (Year)
            data = await ssasApi.getChildren(cubeName, selectedParentMember);
          } else {
            // Fetch all members of the level
            data = await ssasApi.getMembers(cubeName, levelUniqueName);
          }
          setAvailableMembers(data);
        } catch (err) {
          console.error("Failed to fetch members:", err);
        } finally {
          setIsMembersLoading(false);
        }
      } else {
        setAvailableMembers([]);
      }
    };

    fetchMembers();
  }, [cubeName, sliceDimension, sliceHierarchy, sliceLevel, selectedParentMember, sDim, sliceHierarchy]);

  // Reset cascading state when dimension/level changes
  useEffect(() => {
    setSelectedParentMember('');
    setParentMembers([]);
  }, [sliceDimension, sliceLevel]);

  // Auto-select hierarchy if only one exists
  useEffect(() => {
    if (currentDim) {
      if (currentDim.hierarchies.length === 1) setHierarchy(currentDim.hierarchies[0].hierarchy_name);
      else if (!currentDim.hierarchies.some(h => h.hierarchy_name === hierarchy)) setHierarchy('');
      setLevel('');
    }
  }, [currentDim]);

  useEffect(() => {
    if (rowDim) {
      if (rowDim.hierarchies.length === 1) setRowHierarchy(rowDim.hierarchies[0].hierarchy_name);
      else if (!rowDim.hierarchies.some(h => h.hierarchy_name === rowHierarchy)) setRowHierarchy('');
      setRowLevel('');
    }
  }, [rowDim]);

  useEffect(() => {
    if (colDim) {
      if (colDim.hierarchies.length === 1) setColumnHierarchy(colDim.hierarchies[0].hierarchy_name);
      else if (!colDim.hierarchies.some(h => h.hierarchy_name === columnHierarchy)) setColumnHierarchy('');
      setColumnLevel('');
    }
  }, [colDim]);

  useEffect(() => {
    if (sDim) {
      if (sDim.hierarchies.length === 1) setSliceHierarchy(sDim.hierarchies[0].hierarchy_name);
      else if (!sDim.hierarchies.some(h => h.hierarchy_name === sliceHierarchy)) setSliceHierarchy('');
      setSliceLevel('');
    }
  }, [sDim]);

  const currentHier = useMemo(() => currentDim?.hierarchies.find(h => h.hierarchy_name === hierarchy), [currentDim, hierarchy]);
  const rowHierModel = useMemo(() => rowDim?.hierarchies.find(h => h.hierarchy_name === rowHierarchy), [rowDim, rowHierarchy]);
  const colHierModel = useMemo(() => colDim?.hierarchies.find(h => h.hierarchy_name === columnHierarchy), [colDim, columnHierarchy]);
  
  useEffect(() => {
    const updatePreview = async () => {
      if (!cubeName || selectedMeasures.length === 0) {
        setPreviewMDX('');
        return;
      }

      try {
        setIsPreviewLoading(true);
        let mdx = '';
        switch (operation) {
          case 'rollup':
            if (dimension && hierarchy && level) {
              mdx = await ssasApi.previewRollUp({ cube_name: cubeName, measures: selectedMeasures, dimension, hierarchy, to_level: level });
            }
            break;
          case 'drilldown':
            if (dimension && hierarchy && member) {
              mdx = await ssasApi.previewDrillDown({ cube_name: cubeName, measures: selectedMeasures, dimension, hierarchy, parent_member: member });
            }
            break;
          case 'slice':
            if (rowDimension && sliceDimension && sliceMember) {
              mdx = await ssasApi.previewSlice({ 
                cube_name: cubeName, 
                measures: selectedMeasures, 
                row_dimension: rowDimension, 
                row_hierarchy: rowHierarchy, 
                row_level: rowLevel || undefined,
                slice_dimension: sliceDimension, 
                slice_hierarchy: sliceHierarchy, 
                slice_level: sliceLevel || undefined,
                slice_member: sliceMember 
              } as any);
            }
            break;
          case 'dice':
            if (rowDimension && filters) {
              const filtersList: MDXFilter[] = filters.split(';').map(f => {
                const parts = f.trim().split('.');
                return { dimension: parts[0] || '', hierarchy: parts[1] || '', member: parts[2] || '' };
              }).filter(f => f.dimension && f.member);
              mdx = await ssasApi.previewDice({ 
                cube_name: cubeName, 
                measures: selectedMeasures, 
                row_dimension: rowDimension, 
                row_hierarchy: rowHierarchy, 
                row_level: rowLevel || undefined,
                filters: filtersList 
              });
            }
            break;
          case 'pivot':
            if (rowDimension && columnDimension) {
              mdx = await ssasApi.previewPivot({ 
                cube_name: cubeName, 
                measures: selectedMeasures, 
                row_dimension: rowDimension, 
                row_hierarchy: rowHierarchy, 
                row_level: rowLevel || undefined,
                column_dimension: columnDimension, 
                column_hierarchy: columnHierarchy,
                column_level: columnLevel || undefined
              });
            }
            break;
        }
        setPreviewMDX(mdx);
      } catch (err) {
        setPreviewMDX(`Error: ${err instanceof Error ? err.message : 'Unknown error'}`);
      } finally {
        setIsPreviewLoading(false);
      }
    };

    const timer = setTimeout(updatePreview, 500);
    return () => clearTimeout(timer);
  }, [cubeName, operation, selectedMeasures, dimension, hierarchy, level, member, rowDimension, rowHierarchy, sliceDimension, sliceHierarchy, sliceLevel, sliceMember, filters, columnDimension, columnHierarchy]);

  const handleExecute = async () => {
    if (selectedMeasures.length === 0) { setError('Vui lòng chọn ít nhất một chỉ số'); return; }
    try {
      setLoading(true);
      setError(null);
      let result: QueryResult;
      switch (operation) {
        case 'rollup':
          result = await ssasApi.performRollUp({ cube_name: cubeName, measures: selectedMeasures, dimension, hierarchy, to_level: level });
          break;
        case 'drilldown':
          result = await ssasApi.performDrillDown({ cube_name: cubeName, measures: selectedMeasures, dimension, hierarchy, parent_member: member });
          break;
        case 'slice':
          result = await ssasApi.performSlice({ 
            cube_name: cubeName, 
            measures: selectedMeasures, 
            row_dimension: rowDimension, 
            row_hierarchy: rowHierarchy, 
            row_level: rowLevel || undefined,
            slice_dimension: sliceDimension, 
            slice_hierarchy: sliceHierarchy, 
            slice_level: sliceLevel || undefined,
            slice_member: sliceMember 
          } as any);
          break;
        case 'dice':
          const filtersList: MDXFilter[] = filters.split(';').map(f => {
            const parts = f.trim().split('.');
            return { dimension: parts[0] || '', hierarchy: parts[1] || '', member: parts[2] || '' };
          }).filter(f => f.dimension && f.member);
          result = await ssasApi.performDice({ 
            cube_name: cubeName, 
            measures: selectedMeasures, 
            row_dimension: rowDimension, 
            row_hierarchy: rowHierarchy, 
            row_level: rowLevel || undefined,
            filters: filtersList 
          });
          break;
        case 'pivot':
          result = await ssasApi.performPivot({ 
            cube_name: cubeName, 
            measures: selectedMeasures, 
            row_dimension: rowDimension, 
            row_hierarchy: rowHierarchy, 
            row_level: rowLevel || undefined,
            column_dimension: columnDimension, 
            column_hierarchy: columnHierarchy,
            column_level: columnLevel || undefined
          });
          break;
        default: throw new Error('Unknown operation');
      }
      onResult(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Thao tác thất bại');
    } finally {
      setLoading(false);
    }
  };

  const currentOp = OPERATIONS.find(o => o.id === operation);

  if (metaLoading) return <div className="card h-64 flex flex-col items-center justify-center text-slate-400"><Loader2 className="animate-spin mb-4 text-primary" size={32} /></div>;

  const showHierarchySelector = currentDim && currentDim.hierarchies.length > 1;

  // Manual MDX Formatter and Highlighter
  const renderFormattedMDX = (mdx: string) => {
    if (!mdx || mdx.startsWith('Error') || mdx.startsWith('Wait')) {
      return <div className="text-slate-400 italic text-sm">{mdx}</div>;
    }

    // Basic Formatter
    const formatted = mdx
      .replace(/SELECT\s+/gi, 'SELECT\n  ')
      .replace(/FROM\s+/gi, '\nFROM\n  ')
      .replace(/WHERE\s+/gi, '\nWHERE\n  ')
      .replace(/ON\s+COLUMNS/gi, '\nON COLUMNS')
      .replace(/ON\s+ROWS/gi, '\nON ROWS')
      .replace(/CROSSJOIN\(/gi, 'CROSSJOIN(\n    ')
      .replace(/\},\s+\{/g, '},\n    {');

    // Syntax Highlighting
    return (
      <pre className="text-xs font-mono leading-relaxed overflow-x-auto custom-scrollbar whitespace-pre-wrap">
        {formatted.split(/(\[.*?\]|SELECT|FROM|WHERE|ON\s+COLUMNS|ON\s+ROWS|CROSSJOIN|Members|Children|Measures)/i).map((part, i) => {
          const lower = part.toLowerCase();
          if (['select', 'from', 'where', 'on columns', 'on rows', 'crossjoin'].includes(lower)) {
            return <span key={i} className="text-blue-600 font-bold">{part}</span>;
          }
          if (lower === 'members' || lower === 'children' || lower === 'measures') {
            return <span key={i} className="text-amber-600 italic">{part}</span>;
          }
          if (part.startsWith('[') && part.endsWith(']')) {
            return <span key={i} className="text-emerald-600 font-semibold">{part}</span>;
          }
          return part;
        })}
      </pre>
    );
  };

  return (
    <div className="card border border-slate-200 overflow-hidden !p-0 shadow-none">
      <div className="grid grid-cols-1 md:grid-cols-12">
        <div className="md:col-span-3 bg-slate-50 border-r border-slate-200 p-2 space-y-1">
          {OPERATIONS.map((op) => (
            <button key={op.id} onClick={() => { setOperation(op.id); setError(null); }} className={cn("w-full flex items-center p-3 rounded-lg text-sm font-semibold transition-none", operation === op.id ? "bg-white text-primary border border-slate-200" : "text-slate-500")}>
              {op.label}</button>
          ))}
        </div>

        <div className="md:col-span-9 p-8 space-y-8">
          <header className="space-y-1">
            <h3 className="text-xl font-bold flex items-center gap-2">{currentOp?.label}</h3>
            <p className="text-slate-500 text-sm leading-relaxed">{currentOp?.desc}</p>
          </header>

          <div className="space-y-8">
            <div className="space-y-3">
              <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block ml-1 text-left flex items-center gap-2"><Layers size={14} /> Chỉ số (Measures)</label>
              <div className="flex flex-wrap gap-2">
                {measuresList.map(m => (
                  <button key={m.measure_unique_name} onClick={() => { const prev = selectedMeasures; setSelectedMeasures(prev.includes(m.measure_name) ? prev.filter(x => x !== m.measure_name) : [...prev, m.measure_name]); }} className={cn("flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold transition-none border", selectedMeasures.includes(m.measure_name) ? "bg-primary text-white border-primary" : "bg-white text-slate-500 border-slate-200")}>
                    {selectedMeasures.includes(m.measure_name) && <Check size={12} />}{m.measure_caption}</button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-8 gap-y-6">
              {(operation === 'rollup' || operation === 'drilldown') && (
                <>
                  <div className={cn("space-y-2", !showHierarchySelector && "lg:col-span-2")}>
                    <label className="text-xs font-bold uppercase tracking-widest text-slate-400 block ml-1 text-left">Chiều dữ liệu (Dimension)</label>
                    <div className="relative">
                      <select className="input w-full appearance-none pr-10" value={dimension} onChange={(e) => setDimension(e.target.value)}>
                        <option value="">Chọn chiều dữ liệu...</option>
                        {dimensions.map(d => <option key={d.dimension_name} value={d.dimension_name}>{d.dimension_caption}</option>)}
                      </select>
                      <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={16} />
                    </div>
                  </div>

                  {showHierarchySelector && (
                    <div className="space-y-2">
                      <label className="text-xs font-bold uppercase tracking-widest text-slate-400 block ml-1 text-left">Phân cấp (Hierarchy)</label>
                      <div className="relative">
                        <select className="input w-full appearance-none pr-10" value={hierarchy} onChange={(e) => { setHierarchy(e.target.value); setLevel(''); }}>
                          <option value="">Chọn phân cấp...</option>
                          {currentDim?.hierarchies.map(h => <option key={h.hierarchy_name} value={h.hierarchy_name}>{h.hierarchy_caption}</option>)}
                        </select>
                        <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={16} />
                      </div>
                    </div>
                  )}

                  {operation === 'rollup' ? (
                    <div className="space-y-2 lg:col-span-2">
                      <label className="text-xs font-bold uppercase tracking-widest text-slate-400 block ml-1 text-left">Mức độ mục tiêu (Target Level)</label>
                      <div className="relative">
                        <select className="input w-full appearance-none pr-10 disabled:bg-slate-50" value={level} disabled={!hierarchy} onChange={(e) => setLevel(e.target.value)}>
                          <option value="">Chọn mức độ...</option>
                          {currentHier?.levels.map(l => <option key={l.level_name} value={l.level_name}>{l.level_caption}</option>)}
                        </select>
                        <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={16} />
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2 lg:col-span-2">
                      <label className="text-xs font-bold uppercase tracking-widest text-slate-400 block ml-1 text-left">Phần tử cha (Parent Member)</label>
                      <input className="input w-full" type="text" value={member} onChange={(e) => setMember(e.target.value)} placeholder="e.g. [2024]" />
                    </div>
                  )}
                </>
              )}

              {operation === 'slice' && (
                <>
                  <div className="space-y-2"><label className="text-xs font-bold uppercase tracking-widest text-slate-400 block ml-1 text-left">Hiển thị theo chiều (Row Dimension)</label>
                    <select className="input w-full" value={rowDimension} onChange={(e) => setRowDimension(e.target.value)}>
                      <option value="">Chọn...</option>
                      {dimensions.map(d => <option key={d.dimension_name} value={d.dimension_name}>{d.dimension_caption}</option>)}
                    </select></div>
                  
                  <div className="space-y-2"><label className="text-xs font-bold uppercase tracking-widest text-slate-400 block ml-1 text-left">Mức độ hiển thị (Row Level)</label>
                    <select className="input w-full" value={rowLevel} disabled={!rowHierarchy} onChange={(e) => setRowLevel(e.target.value)}>
                      <option value="">Tất cả mức độ</option>
                      {rowHierModel?.levels.map(l => <option key={l.level_name} value={l.level_name}>{l.level_caption}</option>)}
                    </select></div>

                  {rowDim && rowDim.hierarchies.length > 1 && (
                    <div className="space-y-2 lg:col-span-2"><label className="text-xs font-bold uppercase tracking-widest text-slate-400 block ml-1 text-left">Phân cấp hiển thị (Hierarchy)</label>
                      <select className="input w-full" value={rowHierarchy} onChange={(e) => setRowHierarchy(e.target.value)}>
                        <option value="">Chọn...</option>
                        {rowDim.hierarchies.map(h => <option key={h.hierarchy_name} value={h.hierarchy_name}>{h.hierarchy_caption}</option>)}
                      </select></div>
                  )}

                   <div className="space-y-4 lg:col-span-2 p-5 bg-slate-50 rounded-xl border border-slate-200 mt-2">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                      <div className="space-y-1"><label className="text-[10px] font-bold text-slate-500 uppercase">Lọc theo chiều (Slicer)</label>
                        <select className="input w-full !text-xs" value={sliceDimension} onChange={(e) => setSliceDimension(e.target.value)}>
                          <option value="">Chọn...</option>{dimensions.map(d => <option key={d.dimension_name} value={d.dimension_name}>{d.dimension_caption}</option>)}
                        </select></div>
                      
                      {sDim && (
                        <>
                          {sDim.hierarchies.length > 1 && (
                            <div className="space-y-1"><label className="text-[10px] font-bold text-slate-500 uppercase">Phân cấp lọc</label>
                              <select className="input w-full !text-xs" value={sliceHierarchy} 
                                onChange={(e) => setSliceHierarchy(e.target.value)}
                              >
                                <option value="">Chọn...</option>{sDim.hierarchies.map(h => <option key={h.hierarchy_name} value={h.hierarchy_name}>{h.hierarchy_caption}</option>)}
                              </select>
                            </div>
                          )}

                          <div className="space-y-1"><label className="text-[10px] font-bold text-slate-500 uppercase">Cấp độ lọc</label>
                            <select className="input w-full !text-xs" value={sliceLevel} disabled={!sliceHierarchy} onChange={(e) => setSliceLevel(e.target.value)}>
                              <option value="">Mặc định (Member)</option>
                              {sliceHierModel?.levels.map(l => <option key={l.level_name} value={l.level_name}>{l.level_caption}</option>)}
                            </select></div>
                        </>
                      )}

                      {/* Cascading Parent Selector (e.g. Chọn Năm) */}
                      {parentMembers.length > 0 && (
                        <div className="flex-1 space-y-2">
                          <label className="text-[10px] font-bold text-slate-500 uppercase block ml-1">Chọn Năm</label>
                          <div className="relative">
                            <select
                              className="input w-full appearance-none pr-10"
                              value={selectedParentMember}
                              onChange={(e) => setSelectedParentMember(e.target.value)}
                            >
                              <option value="">-- Chọn Năm --</option>
                              {parentMembers.map(m => (
                                <option key={m.unique_name} value={m.unique_name}>{m.caption}</option>
                              ))}
                            </select>
                            <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={16} />
                          </div>
                        </div>
                      )}

                      <div className="flex-1 space-y-2">
                        <label className="text-[10px] font-bold text-slate-500 uppercase block ml-1">
                          {sliceLevel.toLowerCase().includes('thang') ? 'Chọn Tháng' : sliceLevel.toLowerCase().includes('quy') ? 'Chọn Quý' : 'Giá trị lọc (Member)'}
                        </label>
                        <div className="relative">
                          {isMembersLoading ? (
                            <div className="flex items-center gap-2 h-11 px-3 bg-white border border-slate-200 rounded-lg text-xs text-slate-400 animate-pulse">
                              <Loader2 size={14} className="animate-spin" /> Đang lấy dữ liệu...
                            </div>
                          ) : (
                            <>
                              <select
                                className="input w-full appearance-none pr-10"
                                value={sliceMember}
                                onChange={(e) => setSliceMember(e.target.value)}
                              >
                                <option value="">-- {availableMembers.length > 0 ? `Chọn ${sliceLevel || 'giá trị'}` : 'Chưa có dữ liệu'} --</option>
                                {availableMembers.map(m => (
                                  <option key={m.unique_name} value={m.unique_name}>{m.caption}</option>
                                ))}
                              </select>
                              <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={16} />
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </>
              )}

              {operation === 'dice' && (
                <>
                  <div className="space-y-2"><label className="text-xs font-bold uppercase tracking-widest text-slate-400 block ml-1 text-left">Hiển thị theo chiều (Row Dimension)</label>
                    <select className="input w-full" value={rowDimension} onChange={(e) => setRowDimension(e.target.value)}>
                      <option value="">Chọn...</option>{dimensions.map(d => <option key={d.dimension_name} value={d.dimension_name}>{d.dimension_caption}</option>)}
                    </select></div>
                  
                  <div className="space-y-2"><label className="text-xs font-bold uppercase tracking-widest text-slate-400 block ml-1 text-left">Mức độ hiển thị (Row Level)</label>
                    <select className="input w-full" value={rowLevel} disabled={!rowHierarchy} onChange={(e) => setRowLevel(e.target.value)}>
                      <option value="">Tất cả mức độ</option>
                      {rowHierModel?.levels.map(l => <option key={l.level_name} value={l.level_name}>{l.level_caption}</option>)}
                    </select></div>

                  <div className="space-y-2 lg:col-span-2">
                    <label className="text-xs font-bold uppercase tracking-widest text-slate-400 block ml-1 text-left">Danh sách bộ lọc (Dice Filters)</label>
                    <input className="input w-full" type="text" value={filters} onChange={(e) => setFilters(e.target.value)} placeholder="Dim.Hier.[Member]; Dim.Hier.[Member]" />
                    <p className="text-[10px] text-slate-400 mt-1">Dùng dấu chấm phẩy (;) để phân tách nhiều bộ lọc</p>
                  </div>
                </>
              )}

              {operation === 'pivot' && (
                <>
                  <div className="space-y-6 lg:col-span-2">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-5 bg-slate-50 rounded-xl border border-slate-200">
                      <div className="space-y-3">
                        <label className="text-xs font-bold text-primary uppercase flex items-center gap-2">Dòng (Hiển thị theo)</label>
                        <select className="input w-full" value={rowDimension} onChange={(e) => setRowDimension(e.target.value)}>
                          <option value="">Chọn chiều dòng...</option>{dimensions.map(d => <option key={d.dimension_name} value={d.dimension_name}>{d.dimension_caption}</option>)}
                        </select>
                        <select className="input w-full !text-xs mt-2" value={rowLevel} disabled={!rowHierarchy} onChange={(e) => setRowLevel(e.target.value)}>
                          <option value="">Mức độ hiển thị dòng</option>
                          {rowHierModel?.levels.map(l => <option key={l.level_name} value={l.level_name}>{l.level_caption}</option>)}
                        </select>
                      </div>
                      <div className="space-y-3">
                        <label className="text-xs font-bold text-primary uppercase flex items-center gap-2">Cột (Hiển thị theo)</label>
                        <select className="input w-full" value={columnDimension} onChange={(e) => setColumnDimension(e.target.value)}>
                          <option value="">Chọn chiều cột...</option>{dimensions.map(d => <option key={d.dimension_name} value={d.dimension_name}>{d.dimension_caption}</option>)}
                        </select>
                        <select className="input w-full !text-xs mt-2" value={columnLevel} disabled={!columnHierarchy} onChange={(e) => setColumnLevel(e.target.value)}>
                          <option value="">Mức độ hiển thị cột</option>
                          {colHierModel?.levels.map(l => <option key={l.level_name} value={l.level_name}>{l.level_caption}</option>)}
                        </select>
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>
            {/* MDX Query Preview */}
            <div className="space-y-3 pt-6 mt-6 border-t border-slate-100">
              <div className="flex items-center justify-between">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block ml-1 flex items-center gap-2">
                  Truy vấn MDX được tạo
                </label>
                {isPreviewLoading && <Loader2 size={12} className="animate-spin text-primary" />}
              </div>
              <div className="relative group">
                <div className="bg-white border-2 border-slate-100 rounded-xl p-4 min-h-[140px] max-h-[300px] overflow-y-auto shadow-inner text-left">
                  {previewMDX ? (
                    renderFormattedMDX(previewMDX)
                  ) : (
                    <span className="text-slate-400 italic">Hoàn tất lựa chọn để tạo câu lệnh MDX...</span>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="pt-6 border-t border-slate-100 flex items-center justify-between gap-4">
            {error && <div className="flex-1 text-rose-600 bg-rose-50 px-4 py-3 rounded-xl text-xs font-bold border border-rose-100 truncate">{error}</div>}
            <div className="flex-1" /><button onClick={handleExecute} disabled={loading || !cubeName || metaLoading} className={cn("btn-primary flex items-center gap-2 px-8 py-4 text-base shrink-0 shadow-none transition-none", (loading || !cubeName || metaLoading) && "opacity-50 cursor-not-allowed")}>
              {loading ? <><Loader2 className="animate-spin" size={20} /> Đang chạy...</> : <><Play fill="currentColor" size={18} /> Chạy truy vấn</>}</button>
          </div>
        </div>
      </div>
    </div>
  );
};
