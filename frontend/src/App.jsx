import React from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Store, LayoutDashboard, Calculator, PackageSearch, Languages } from 'lucide-react';

import Dashboard from './pages/Dashboard';
import Inventory from './pages/Inventory';
import PointOfSale from './pages/PointOfSale';

const Layout = ({ children }) => {
  const { t, i18n } = useTranslation();
  const location = useLocation();

  const changeLanguage = (lng) => {
    i18n.changeLanguage(lng);
  };

  const navItems = [
    { path: '/', label: t('nav_dashboard'), icon: LayoutDashboard },
    { path: '/pos', label: t('nav_pos'), icon: Calculator },
    { path: '/inventory', label: t('nav_inventory'), icon: PackageSearch }
  ];

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[#8cc6e6]">
      {/* Sidebar / Bottom Nav for Mobile */}
      <nav className="fixed bottom-0 w-full md:relative md:w-64 bg-white shadow-xl z-50 md:min-h-screen">
        <div className="hidden md:flex items-center space-x-3 p-6 text-indigo-700">
          <Store className="w-8 h-8" />
          <span className="text-xl font-bold">{t('app_title')}</span>
        </div>
        
        <div className="flex md:flex-col justify-around md:justify-start px-2 py-3 md:px-4 md:py-0 md:space-y-2 pb-safe">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex flex-col md:flex-row items-center p-3 rounded-2xl transition-all duration-300 ${
                  active 
                    ? 'bg-indigo-600 text-white shadow-md transform scale-105' 
                    : 'text-slate-500 hover:bg-indigo-50 hover:text-indigo-600'
                }`}
              >
                <Icon className="w-6 h-6 md:mr-3" />
                <span className="text-xs md:text-[15px] font-medium mt-1 md:mt-0">{item.label}</span>
              </Link>
            )
          })}
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-1 w-full pb-20 md:pb-0 overflow-y-auto">
        {/* Header bar */}
        <header className="bg-white/70 backdrop-blur-md sticky top-0 z-40 border-b border-slate-200 px-6 py-4 flex justify-between items-center shadow-sm">
          <h1 className="text-xl font-bold text-slate-800 md:hidden">{t('app_title')}</h1>
          <div className="hidden md:block text-slate-600 font-semibold">{t(navItems.find(n => n.path === location.pathname)?.label || '')}</div>
          
          <div className="flex items-center space-x-2 bg-indigo-50/50 p-1.5 rounded-full border border-indigo-100">
            <Languages className="w-5 h-5 text-indigo-500 ml-2" />
            <select 
              className="bg-transparent text-sm font-medium text-slate-700 outline-none cursor-pointer pr-2"
              value={i18n.language} 
              onChange={(e) => changeLanguage(e.target.value)}
            >
              <option value="en">English</option>
              <option value="hi">हिंदी</option>
              <option value="kn">ಕನ್ನಡ</option>
            </select>
          </div>
        </header>

        <div className="p-4 md:p-8 max-w-7xl mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
};

const App = () => {
  return (
    <Router>
      <Layout>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/inventory" element={<Inventory />} />
          <Route path="/pos" element={<PointOfSale />} />
        </Routes>
      </Layout>
    </Router>
  );
};

export default App;
