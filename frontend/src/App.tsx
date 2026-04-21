import { useState, useEffect } from 'react';
import { CubeSelector } from './components/CubeSelector';
import { DimensionExplorer } from './components/DimensionExplorer';
import { OLAPControls } from './components/OLAPControls';
import { DataTable } from './components/DataTable';
import { DataChart } from './components/DataChart';
import { ssasApi } from './services/ssasApi';
import type { QueryResult } from './types/ssas.types';
import { Activity, AlertCircle, RefreshCw, Database, Layout, Table } from 'lucide-react';
import { cn } from './utils/cn';

function App() {
  const [selectedCube, setSelectedCube] = useState<string>('');
  const [queryResult, setQueryResult] = useState<QueryResult | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<'connected' | 'disconnected' | 'checking' | 'error'>('checking');

  useEffect(() => {
    checkConnection();
  }, []);

  const checkConnection = async () => {
    try {
      const health = await ssasApi.healthCheck();
      setConnectionStatus(health.ssas_connected ? 'connected' : 'disconnected');
    } catch (err) {
      setConnectionStatus('error');
    }
  };

  const handleCubeSelect = (cubeName: string) => {
    setSelectedCube(cubeName);
    setQueryResult(null);
  };

  const handleResult = (result: QueryResult) => {
    setQueryResult(result);
  };

  return (
    <div className="min-h-screen flex flex-col font-sans text-slate-900 bg-slate-50">
      <header className="fixed top-0 left-0 right-0 h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6 z-50">
        <div className="flex items-center gap-3">
          <div className="bg-primary p-2 rounded-lg text-white shadow-sm shadow-primary/20">
            <Database size={24} />
          </div>
          <h1 className="text-xl font-bold font-mono tracking-tight text-slate-900 uppercase">
            SSAS <span className="text-primary">Explorer</span>
          </h1>
        </div>

        <div className={cn(
          "flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold uppercase tracking-wider transition-colors duration-300",
          connectionStatus === 'connected' && "bg-emerald-50 text-emerald-600 border border-emerald-100",
          connectionStatus === 'disconnected' && "bg-rose-50 text-rose-600 border border-rose-100",
          connectionStatus === 'checking' && "bg-amber-50 text-amber-600 border border-amber-100",
          connectionStatus === 'error' && "bg-rose-50 text-rose-600 border border-rose-100"
        )}>
          {connectionStatus === 'connected' && (
            <><Activity size={14} className="animate-pulse" /> Đã kết nối</>
          )}
          {connectionStatus === 'disconnected' && (
            <><AlertCircle size={14} /> Mất kết nối</>
          )}
          {connectionStatus === 'checking' && (
            <><RefreshCw size={14} className="animate-spin" /> Đang kiểm tra</>
          )}
          {connectionStatus === 'error' && (
            <><AlertCircle size={14} /> Lỗi kết nối</>
          )}
        </div>
      </header>

      <div className="flex flex-1 pt-16 h-full overflow-hidden">
        <aside className="w-[450px] border-r border-slate-200 bg-white overflow-y-auto hidden lg:flex flex-col shrink-0">
          <div className="p-6 space-y-8">
            <section>
              <div className="flex items-center gap-2 text-slate-400 mb-4 px-1">
                <Layout size={18} />
                <h3 className="text-xs font-bold uppercase tracking-widest text-left">Danh sách Cube</h3>
              </div>
              <CubeSelector onCubeSelect={handleCubeSelect} selectedCube={selectedCube} />
            </section>
            
            {selectedCube && (
              <section className="animate-in fade-in slide-in-from-left-4 duration-500">
                <div className="flex items-center gap-2 text-slate-400 mb-4 px-1">
                  <Table size={18} />
                  <h3 className="text-xs font-bold uppercase tracking-widest text-left">Cấu trúc dữ liệu</h3>
                </div>
                <div className="overflow-x-hidden">
                  <DimensionExplorer cubeName={selectedCube} />
                </div>
              </section>
            )}
          </div>
        </aside>

        <main className="flex-1 overflow-y-auto p-6 md:p-8 lg:p-10 scroll-smooth text-left">
          <div className="max-w-7xl mx-auto space-y-8">
            {selectedCube ? (
              <>
                <div className="space-y-2">
                  <h2 className="text-2xl font-bold font-mono uppercase tracking-tight text-slate-800">
                    Trung tâm truy vấn: <span className="text-primary">{selectedCube}</span>
                  </h2>
                  <p className="text-slate-500 text-sm">Thực hiện các thao tác OLAP và khám phá các chiều dữ liệu.</p>
                </div>
                <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 fill-mode-both">
                  <OLAPControls cubeName={selectedCube} onResult={handleResult} />
                </div>
                <div className="animate-in fade-in slide-in-from-bottom-6 duration-700 delay-200 fill-mode-both">
                  <DataChart result={queryResult} />
                  <div className="mt-8">
                    <DataTable result={queryResult} />
                  </div>
                </div>
              </>
            ) : (
              <div className="h-[70vh] flex flex-col items-center justify-center text-center space-y-6 max-w-lg mx-auto bg-white rounded-3xl border border-slate-200 shadow-sm p-12 animate-in zoom-in-95 duration-500">
                <div className="w-20 h-20 bg-primary/5 text-primary rounded-3xl flex items-center justify-center mb-2">
                  <Database size={40} />
                </div>
                <div className="space-y-3">
                  <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 text-center">
                    Sẵn sàng khám phá?
                  </h2>
                  <p className="text-slate-500 text-lg leading-relaxed text-center">
                    Chọn một OLAP Cube từ thanh bên để phân tích cấu trúc và thực hiện các câu lệnh MDX phức tạp.
                  </p>
                </div>
                <div className="pt-4 flex flex-wrap justify-center gap-3">
                  <div className="px-4 py-2 bg-slate-100 rounded-full text-xs font-bold text-slate-500 flex items-center gap-2">
                    <Activity size={14} /> Phân tích thời gian thực
                  </div>
                  <div className="px-4 py-2 bg-slate-100 rounded-full text-xs font-bold text-slate-500 flex items-center gap-2">
                    <RefreshCw size={14} /> Bộ máy MDX v3
                  </div>
                </div>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}

export default App;
