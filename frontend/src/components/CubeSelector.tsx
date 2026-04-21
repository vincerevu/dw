import { useState, useEffect } from 'react';
import { ssasApi } from '../services/ssasApi';
import { Box, ChevronRight, Search, Loader2 } from 'lucide-react';
import { cn } from '../utils/cn';
import type { CubeInfo } from '../types/ssas.types';

interface CubeSelectorProps {
  onCubeSelect: (cubeName: string) => void;
  selectedCube: string;
}

export const CubeSelector: React.FC<CubeSelectorProps> = ({ onCubeSelect, selectedCube }) => {
  const [cubes, setCubes] = useState<CubeInfo[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetchCubes();
  }, []);

  const fetchCubes = async () => {
    try {
      setLoading(true);
      const data = await ssasApi.getCubes();
      setCubes(data);
    } catch (err) {
      console.error('Failed to fetch cubes', err);
    } finally {
      setLoading(false);
    }
  };

  const filteredCubes = cubes.filter(c => 
    c.cube_name.toLowerCase().includes(search.toLowerCase()) || 
    (c.description && c.description.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="space-y-4">
      <div className="relative group">
        <input
          type="text"
          placeholder="Tìm kiếm cube..."
          className="input w-full pl-10 pr-4 py-2 text-sm bg-slate-50 border-slate-200 transition-none shadow-none"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 transition-none" size={16} />
      </div>

      <div className="space-y-1.5 max-h-[400px] overflow-y-auto overflow-x-hidden pr-2 custom-scrollbar transition-none">
        {loading ? (
          <div className="flex items-center justify-center p-8 text-slate-400 font-bold uppercase text-[10px] tracking-widest">
            <Loader2 className="animate-spin mr-2" size={14} />
            Đang tải danh sách cube...
          </div>
        ) : filteredCubes.length > 0 ? (
          filteredCubes.map((cube) => (
            <button
              key={cube.cube_name}
              onClick={() => onCubeSelect(cube.cube_name)}
              className={cn(
                "w-full flex items-center justify-between p-3 rounded-xl text-left border transition-none",
                selectedCube === cube.cube_name
                  ? "bg-primary text-white border-primary shadow-none"
                  : "bg-white text-slate-600 border-slate-100"
              )}
            >
              <div className="flex items-center gap-3 transition-none min-w-0">
                <div className={cn(
                  "p-2 rounded-lg transition-none shrink-0",
                  selectedCube === cube.cube_name ? "bg-white/20" : "bg-slate-100"
                )}>
                  <Box size={18} />
                </div>
                <div className="min-w-0">
                  <div className="font-bold text-sm tracking-tight truncate w-full" title={cube.cube_caption || cube.cube_name}>
                    {cube.cube_caption || cube.cube_name}
                  </div>
                  {cube.description && (
                    <div className={cn(
                      "text-[10px] truncate w-full mt-0.5",
                      selectedCube === cube.cube_name ? "text-white/80" : "text-slate-400"
                    )} title={cube.description}>
                      {cube.description}
                    </div>
                  )}
                  {cube.last_updated && (
                    <div className={cn(
                      "text-[10px] mt-0.5 font-medium opacity-60 uppercase tracking-widest",
                      selectedCube === cube.cube_name ? "text-white" : "text-slate-400"
                    )}>
                      Cập nhật: {new Date(cube.last_updated).toLocaleDateString()}
                    </div>
                  )}
                </div>
              </div>
              <ChevronRight size={16} className={cn(
                "transition-none shrink-0",
                selectedCube === cube.cube_name ? "opacity-100" : "opacity-0"
              )} />
            </button>
          ))
        ) : (
          <div className="p-8 text-center bg-slate-50 rounded-2xl border border-slate-100">
            <p className="text-sm text-slate-400 italic">Không tìm thấy cube nào khớp với "{search}"</p>
          </div>
        )}
      </div>
    </div>
  );
};
