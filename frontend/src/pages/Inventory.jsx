import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import axios from 'axios';
import { PlusCircle, Save, Minus, Plus, Trash2 } from 'lucide-react';

const Inventory = () => {
  const { t, i18n } = useTranslation();
  const [items, setItems] = useState([]);
  const [form, setForm] = useState({ name: '', category: 'Groceries', stock: '', reorder_level: '', price: '' });
  const [showAdd, setShowAdd] = useState(false);

  useEffect(() => {
    fetchInventory();
  }, []);

  const fetchInventory = async () => {
    const res = await axios.get('http://127.0.0.1:8000/inventory/');
    setItems(res.data);
  };

  const handleUpdate = async (item, stock_val, price_val) => {
    const s = stock_val !== undefined ? stock_val : item.stock;
    const p = price_val !== undefined ? price_val : item.price;
    await axios.put(`http://127.0.0.1:8000/inventory/${item.id}?stock_update=${s}&price_update=${p}`);
    fetchInventory();
  };

  const handleRestock = async (item) => {
    const restockAmount = item.reorder_level > 0 ? item.reorder_level * 2 : 50;
    handleUpdate(item, item.stock + restockAmount, undefined);
  };

  const handleDelete = async (id) => {
      await axios.delete(`http://127.0.0.1:8000/inventory/${id}`);
      fetchInventory();
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    await axios.post('http://127.0.0.1:8000/inventory/', {
      ...form,
      stock: parseInt(form.stock),
      reorder_level: parseInt(form.reorder_level),
      price: parseFloat(form.price)
    });
    setForm({ name: '', category: 'Groceries', stock: '', reorder_level: '', price: '' });
    setShowAdd(false);
    fetchInventory();
  };

  const getItemName = (nameObj) => {
      if (typeof nameObj === 'string') return nameObj;
      return nameObj[i18n.language] || nameObj.en || "Unknown";
  };

  return (
    <div className="animate-in slide-in-from-bottom-4 duration-500 fade-in space-y-6">
      
      <div className="flex justify-between items-center bg-white p-6 rounded-3xl shadow-sm border border-slate-100">
        <h2 className="text-2xl font-bold text-slate-800">{t('nav_inventory')}</h2>
        <button 
          onClick={() => setShowAdd(!showAdd)}
          className="flex items-center space-x-2 bg-indigo-600 text-white px-5 py-2.5 rounded-full font-medium hover:bg-indigo-700 transition-all shadow-md shadow-indigo-200"
        >
          <PlusCircle className="w-5 h-5" />
          <span>{t('add_item')}</span>
        </button>
      </div>

      {showAdd && (
        <div className="bg-white p-6 rounded-3xl shadow-md border border-indigo-100 flex flex-col md:flex-row gap-4 mb-6">
          <input placeholder={t('item_name')} value={form.name} onChange={e => setForm({...form, name: e.target.value})} className="flex-1 border p-3 rounded-xl bg-slate-50 focus:ring-2 ring-indigo-200 outline-none" />
          <input placeholder={t('stock')} type="number" value={form.stock} onChange={e => setForm({...form, stock: e.target.value})} className="w-24 border p-3 rounded-xl bg-slate-50 focus:ring-2 ring-indigo-200 outline-none" />
          <input placeholder={t('price')} type="number" value={form.price} onChange={e => setForm({...form, price: e.target.value})} className="w-24 border p-3 rounded-xl bg-slate-50 focus:ring-2 ring-indigo-200 outline-none" />
          <input placeholder={t('reorder_level')} type="number" value={form.reorder_level} onChange={e => setForm({...form, reorder_level: e.target.value})} className="w-32 border p-3 rounded-xl bg-slate-50 focus:ring-2 ring-indigo-200 outline-none" />
          <button onClick={handleAdd} className="bg-emerald-500 text-white p-3 rounded-xl hover:bg-emerald-600 transition-colors shadow-sm flex items-center justify-center">
            <Save className="w-6 h-6" />
          </button>
        </div>
      )}

      <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-slate-50 border-b border-slate-100 text-slate-500 text-sm tracking-wider uppercase">
            <tr>
              <th className="px-6 py-4 font-semibold">{t('item_name')}</th>
              <th className="px-6 py-4 font-semibold">{t('stock')}</th>
              <th className="px-6 py-4 font-semibold">{t('price')}</th>
              <th className="px-6 py-4 font-semibold hidden md:table-cell">{t('reorder_level')}</th>
              <th className="px-6 py-4 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-slate-700">
            {items.map(item => (
              <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                <td className="px-6 py-4 font-medium">{getItemName(item.name)}</td>
                <td className="px-6 py-4">
                  <div className="flex items-center space-x-2">
                      <button onClick={() => handleUpdate(item, Math.max(0, item.stock - 1), undefined)} className="text-slate-400 hover:text-slate-600"><Minus className="w-4 h-4" /></button>
                      <span className={`px-2.5 py-1 rounded-full text-sm font-semibold w-12 text-center inline-block ${
                        item.stock === 0 ? 'bg-red-200 text-red-800 animate-pulse' :
                        item.stock <= item.reorder_level ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'
                      }`}>
                        {item.stock}
                      </span>
                      <button onClick={() => handleUpdate(item, item.stock + 1, undefined)} className="text-slate-400 hover:text-slate-600"><Plus className="w-4 h-4" /></button>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center space-x-2">
                       <button onClick={() => handleUpdate(item, undefined, Math.max(0, item.price - 1))} className="text-slate-400 hover:text-slate-600"><Minus className="w-4 h-4" /></button>
                       <span className="font-semibold w-12 text-center inline-block">₹{item.price}</span>
                       <button onClick={() => handleUpdate(item, undefined, item.price + 1)} className="text-slate-400 hover:text-slate-600"><Plus className="w-4 h-4" /></button>
                  </div>
                </td>
                <td className="px-6 py-4 hidden md:table-cell">{item.reorder_level}</td>
                <td className="px-6 py-4 text-right flex items-center justify-end space-x-3">
                    {item.stock <= item.reorder_level && (
                        <button 
                          onClick={() => handleRestock(item)}
                          className="bg-indigo-100 text-indigo-700 px-3 py-1.5 rounded-lg text-sm font-bold hover:bg-indigo-200"
                        >
                            Restock
                        </button>
                    )}
                    <button 
                        onClick={() => handleDelete(item.id)}
                        className="text-red-400 hover:text-red-600 hover:bg-red-50 p-2 rounded-lg transition-colors"
                    >
                        <Trash2 className="w-5 h-5" />
                    </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Inventory;
