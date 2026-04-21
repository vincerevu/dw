import React from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from 'recharts';
import { PieChart as PieChartIcon } from 'lucide-react';
import type { QueryResult } from '../types/ssas.types';

interface DataChartProps {
  result: QueryResult | null;
}

const COLORS = ['#2563eb', '#16a34a', '#d97706', '#dc2626', '#9333ea', '#0891b2'];

export const DataChart: React.FC<DataChartProps> = ({ result }) => {

  if (!result || result.rows.length === 0 || result.columns.length < 2) {
    return null;
  }

  const dimensionCol = result.columns[0];
  const measureCols = result.columns.slice(1);
  const chartData = result.rows;

  // Determine if we need dual axis (simplified check: first measure is much smaller/larger than second)
  const useDualAxis = measureCols.length === 2;

  const renderChart = () => {
    const commonProps = {
      data: chartData,
      margin: { top: 20, right: 30, left: 20, bottom: 60 }
    };

    const renderMeasures = () => {
      return measureCols.map((col: string, index: number) => {
        const yAxisId = useDualAxis ? (index === 0 ? "left" : "right") : "left";
        
        return (
          <Bar 
            key={col} yAxisId={yAxisId} dataKey={col} 
            fill={COLORS[index % COLORS.length]} radius={[4, 4, 0, 0]} 
            maxBarSize={60} 
          />
        );
      });
    };

    return (
      <BarChart {...commonProps}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
        <XAxis 
          dataKey={dimensionCol} 
          tick={{ fill: '#64748b', fontSize: 11 }}
          tickLine={false}
          axisLine={{ stroke: '#cbd5e1' }}
          angle={-45}
          textAnchor="end"
          interval={0}
        />
        <YAxis 
          yAxisId="left"
          tick={{ fill: '#64748b', fontSize: 11 }}
          tickLine={false}
          axisLine={false}
          tickFormatter={(value) => new Intl.NumberFormat('en-US', { notation: 'compact', compactDisplay: 'short' }).format(value)}
        />
        {useDualAxis && (
          <YAxis 
            yAxisId="right"
            orientation="right"
            tick={{ fill: COLORS[1], fontSize: 11 }}
            tickLine={false}
            axisLine={false}
            tickFormatter={(value) => new Intl.NumberFormat('en-US', { notation: 'compact', compactDisplay: 'short' }).format(value)}
          />
        )}
        <Tooltip 
          cursor={{ fill: '#f8fafc' }}
          contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
          formatter={(value: number) => new Intl.NumberFormat('vi-VN').format(value)}
        />
        <Legend wrapperStyle={{ paddingTop: '20px' }} />
        {renderMeasures()}
      </BarChart>
    );
  };

  return (
    <div className="space-y-4 animate-in fade-in duration-500 mt-8">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="bg-slate-900 p-1.5 rounded-lg text-white">
            <PieChartIcon size={16} />
          </div>
          <h3 className="text-sm font-bold uppercase tracking-widest text-slate-700">Trực quan hóa dữ liệu</h3>
        </div>

      </div>
      
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 overflow-hidden">
        <div className="h-[400px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            {renderChart()}
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
