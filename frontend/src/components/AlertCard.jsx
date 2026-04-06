import React from 'react';
import { AlertCircle, FileWarning, TrendingDown, TriangleAlert } from 'lucide-react';

const AlertCard = ({ alert }) => {
  const isHigh = alert.severity === 'high';
  const isMed = alert.severity === 'medium';
  
  const getColors = () => {
    switch (alert.type) {
      case 'stock_shortage':
        return isHigh ? 'bg-red-50/80 border-red-200 text-red-800' : 'bg-orange-50/80 border-orange-200 text-orange-800';
      case 'payment_mismatch':
        return 'bg-pink-50/80 border-pink-200 text-pink-800';
      case 'sales_anomaly':
        return 'bg-purple-50/80 border-purple-200 text-purple-800';
      default:
        return 'bg-slate-50 border-slate-200 text-slate-800';
    }
  };

  const getIcon = () => {
    switch (alert.type) {
      case 'stock_shortage': return <TriangleAlert className="w-5 h-5" />;
      case 'payment_mismatch': return <FileWarning className="w-5 h-5" />;
      case 'sales_anomaly': return <TrendingDown className="w-5 h-5" />;
      default: return <AlertCircle className="w-5 h-5" />;
    }
  };

  // Add micro interactions and premium drop shadows
  return (
    <div className={`flex items-start p-4 rounded-2xl border backdrop-blur-sm shadow-sm transition-all duration-300 hover:shadow-md hover:-translate-y-0.5 ${getColors()}`}>
      <div className="p-2 rounded-full bg-white/60 mr-3 shadow-sm">
        {getIcon()}
      </div>
      <div>
        <h4 className="font-bold text-[15px] mb-0.5">{alert.title}</h4>
        <p className="text-sm opacity-90 leading-relaxed">{alert.description}</p>
        <span className="text-[11px] opacity-70 font-medium uppercase tracking-wider mt-2 block">
          {new Date(alert.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </span>
      </div>
    </div>
  );
};

export default AlertCard;
