import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import axios from 'axios';
import AlertCard from '../components/AlertCard';
import { Activity, RefreshCw } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const Dashboard = () => {
  const { t, i18n } = useTranslation();
  const [insights, setInsights] = useState([]);
  const [advice, setAdvice] = useState([]);
  const [stats, setStats] = useState(null);
  const [chartView, setChartView] = useState('weekly');
  const [loading, setLoading] = useState(true);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const [resInsights, resAdvice, resStats] = await Promise.all([
        axios.get(`http://127.0.0.1:8000/insights/?lang=${i18n.language}`),
        axios.get(`http://127.0.0.1:8000/insights/advice?lang=${i18n.language}`),
        axios.get('http://127.0.0.1:8000/insights/stats')
      ]);
      setInsights(resInsights.data);
      setAdvice(resAdvice.data.advice || []);
      setStats(resStats.data);
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchDashboardData();
  }, [i18n.language]);

  return (
    <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500 fade-in">
      {/* Header Section */}
      <div className="flex justify-between items-end bg-gradient-to-r from-indigo-500 to-indigo-600 p-8 rounded-3xl text-white shadow-xl shadow-indigo-200/50">
        <div>
          <p className="text-indigo-100 font-medium mb-1">{t('today_sales')}</p>
          <h2 className="text-4xl md:text-5xl font-extrabold tracking-tight">
            ₹{stats?.today_sales ?? '...'} 
            {stats && stats.growth_percentage && (
                <span className={`text-lg font-medium ml-2 ${stats.growth_percentage.includes('↑') ? 'text-emerald-300' : 'text-red-300'}`}>
                  {stats.growth_percentage}
                </span>
            )}
          </h2>
        </div>
        <div className="hidden md:block p-4 bg-white/20 rounded-2xl backdrop-blur-md">
          <Activity className="w-8 h-8 text-white" />
        </div>
      </div>

      {/* Chart Section */}
      <div className="bg-white rounded-3xl p-6 md:p-8 shadow-sm border border-slate-100 relative overflow-hidden">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-xl font-bold text-slate-800">Sales Trend</h3>
          <div className="flex bg-slate-100 rounded-lg p-1">
            <button 
              onClick={() => setChartView('weekly')}
              className={`px-4 py-1.5 rounded-md text-sm font-semibold transition-all ${chartView === 'weekly' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
            >
              Weekly
            </button>
            <button 
              onClick={() => setChartView('monthly')}
              className={`px-4 py-1.5 rounded-md text-sm font-semibold transition-all ${chartView === 'monthly' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
            >
              Monthly
            </button>
          </div>
        </div>
        
        <div className="h-72 w-full">
          {stats && (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartView === 'weekly' ? stats.weekly_chart : stats.monthly_chart}
                margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} dx={-10} />
                <CartesianGrid vertical={false} stroke="#e2e8f0" strokeDasharray="4 4" />
                <Tooltip 
                  contentStyle={{borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}}
                  cursor={{stroke: '#cbd5e1', strokeWidth: 1, strokeDasharray: '4 4'}}
                />
                <Area type="monotone" dataKey="sales" stroke="#6366f1" strokeWidth={3} fillOpacity={1} fill="url(#colorSales)" />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Insights Section */}
      <div className="bg-white rounded-3xl p-6 md:p-8 shadow-sm border border-slate-100 relative overflow-hidden">
        {/* Decorative background blur */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-50 rounded-full blur-3xl -z-10 -mr-20 -mt-20 opacity-50"></div>
        
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-xl font-bold text-slate-800 flex items-center">
            {t('insights_title')}
            {insights.length > 0 && (
              <span className="ml-3 bg-red-100 text-red-600 text-xs font-bold px-2 py-0.5 rounded-full">
                {insights.length} Action{insights.length !== 1 ? 's' : ''} Needed
              </span>
            )}
          </h3>
          <button 
            onClick={fetchDashboardData}
            className="p-2 text-indigo-500 hover:bg-indigo-50 rounded-full transition-colors flex items-center"
          >
            <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        {loading ? (
          <div className="flex justify-center py-10 opacity-50">
            <RefreshCw className="w-8 h-8 animate-spin text-slate-400" />
          </div>
        ) : insights.length === 0 ? (
          <div className="text-center py-16 bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
            <Activity className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <p className="text-slate-500 font-medium">All good! No smart alerts right now.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {insights.map(alert => (
              <AlertCard key={alert.id} alert={alert} />
            ))}
          </div>
        )}
      </div>

      {/* AI Business Advisor Section */}
      <div className="bg-gradient-to-br from-indigo-50 to-white rounded-3xl p-6 md:p-8 shadow-sm border border-indigo-100 relative overflow-hidden">
        <h3 className="text-xl font-bold text-indigo-900 flex items-center mb-6">
           <Activity className="w-6 h-6 mr-2 text-indigo-500" />
           AI Business Advisor
        </h3>
        
        {loading ? (
             <RefreshCw className="w-6 h-6 animate-spin text-indigo-300 mx-auto" />
        ) : (
            <div className="space-y-4">
                {advice.map((str, i) => (
                    <div key={i} className="flex p-4 bg-white rounded-2xl shadow-sm border border-indigo-50 hover:shadow-md transition">
                        <span className="text-xl mr-3">💡</span>
                        <p className="text-indigo-900 leading-relaxed font-medium text-sm md:text-base">{str}</p>
                    </div>
                ))}
            </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
