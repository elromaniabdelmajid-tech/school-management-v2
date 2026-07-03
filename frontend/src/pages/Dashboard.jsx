import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import {
  GraduationCap, Users, DollarSign, School, BookOpen,
  Package, Briefcase, Clock, ArrowUpRight
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, Legend
} from 'recharts';
import { statisticsService } from '../services/statisticsService';
import { useAuth } from '../contexts/AuthContext';
import Card from '../components/common/Card';
import Badge from '../components/common/Badge';
import { formatCurrency } from '../utils/helpers';

const GENDER_COLORS = ['#3b82f6', '#ec4899', '#8b5cf6'];

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const { data, isLoading } = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: () => statisticsService.getDashboard(),
    refetchInterval: 30000,
  });

  const d = data?.data || {};
  const counts = d.counts || {};
  const financial = d.financial || {};
  const demographics = d.demographics || {};

  // Données pour les graphiques
  const genderData = [
    { name: 'Garçons', value: demographics.studentsByGender?.male || 0 },
    { name: 'Filles', value: demographics.studentsByGender?.female || 0 },
  ];

  const classData = (demographics.studentsByClass || []).slice(0, 8).map(c => ({
    name: c.name?.length > 10 ? c.name.substring(0, 10) + '…' : c.name,
    élèves: c.count,
  }));

  const paymentData = (financial.recentPayments || []).slice(0, 7).map(p => ({
    name: p.student?.firstName || 'N/A',
    montant: p.amount,
    statut: p.status,
  })).reverse();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600 mx-auto" />
          <p className="mt-4 text-gray-500">Chargement du tableau de bord…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* En-tête */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Bonjour, {user?.firstName} 👋
          </h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">
            Voici les indicateurs de votre établissement
          </p>
        </div>
        <div className="flex items-center space-x-2 text-sm text-gray-500">
          <Clock className="h-4 w-4" />
          <span>Mis à jour en temps réel</span>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {[
          { label: 'Élèves', value: counts.students || 0, icon: GraduationCap, color: 'from-blue-500 to-blue-600', bg: 'bg-blue-50 dark:bg-blue-900/20', text: 'text-blue-600', path: '/students' },
          { label: 'Enseignants', value: counts.teachers || 0, icon: Users, color: 'from-green-500 to-green-600', bg: 'bg-green-50 dark:bg-green-900/20', text: 'text-green-600', path: '/teachers' },
          { label: 'Classes', value: counts.classes || 0, icon: School, color: 'from-purple-500 to-purple-600', bg: 'bg-purple-50 dark:bg-purple-900/20', text: 'text-purple-600', path: '/classes' },
          { label: 'Matières', value: counts.subjects || 0, icon: BookOpen, color: 'from-orange-500 to-orange-600', bg: 'bg-orange-50 dark:bg-orange-900/20', text: 'text-orange-600', path: '/subjects' },
          { label: 'Personnel', value: counts.staff || 0, icon: Briefcase, color: 'from-pink-500 to-pink-600', bg: 'bg-pink-50 dark:bg-pink-900/20', text: 'text-pink-600', path: '/staff' },
          { label: 'Revenus', value: formatCurrency(financial.totalAmount || 0), icon: DollarSign, color: 'from-indigo-500 to-indigo-600', bg: 'bg-indigo-50 dark:bg-indigo-900/20', text: 'text-indigo-600', path: '/payments', isAmount: true },
        ].map((kpi, i) => (
          <div
            key={i}
            onClick={() => navigate(kpi.path)}
            className="relative overflow-hidden bg-white dark:bg-gray-800 rounded-xl shadow-sm p-4 hover:shadow-md transition-all cursor-pointer group"
          >
            <div className="flex items-center justify-between mb-3">
              <div className={`p-2 rounded-lg ${kpi.bg}`}>
                <kpi.icon className={`h-5 w-5 ${kpi.text}`} />
              </div>
              <ArrowUpRight className="h-4 w-4 text-gray-300 group-hover:text-blue-500 transition-colors" />
            </div>
            <p className={`font-bold text-gray-900 dark:text-white ${kpi.isAmount ? 'text-sm' : 'text-2xl'}`}>
              {kpi.value}
            </p>
            <p className="text-xs text-gray-500 mt-1">{kpi.label}</p>
            <div className={`absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r ${kpi.color}`} />
          </div>
        ))}
      </div>

      {/* Graphiques */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Répartition par genre */}
        <Card>
          <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Répartition par Genre</h3>
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie
                data={genderData}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={90}
                paddingAngle={5}
                dataKey="value"
                label={({ name, value }) => `${name}: ${value}`}
              >
                {genderData.map((_, index) => (
                  <Cell key={`cell-${index}`} fill={GENDER_COLORS[index]} />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </Card>

        {/* Élèves par classe */}
        <Card>
          <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Élèves par Classe</h3>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={classData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="élèves" fill="#3b82f6" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        {/* Derniers paiements */}
        <Card>
          <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Derniers Paiements</h3>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={paymentData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip formatter={(value) => formatCurrency(value)} />
              <Bar dataKey="montant" radius={[8, 8, 0, 0]}>
                {paymentData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.statut === 'PAID' ? '#10b981' : '#f59e0b'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Card>

        {/* Résumé rapide */}
        <Card>
          <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Résumé Rapide</h3>
          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-xl text-center">
              <p className="text-2xl font-bold text-green-600">{d.enrollments?.byStatus?.ACTIVE || 0}</p>
              <p className="text-xs text-gray-500 mt-1">Inscriptions actives</p>
            </div>
            <div className="p-4 bg-yellow-50 dark:bg-yellow-900/20 rounded-xl text-center">
              <p className="text-2xl font-bold text-yellow-600">{d.enrollments?.byStatus?.PENDING || 0}</p>
              <p className="text-xs text-gray-500 mt-1">En attente</p>
            </div>
            <div className="p-4 bg-red-50 dark:bg-red-900/20 rounded-xl text-center">
              <p className="text-2xl font-bold text-red-600">{d.stock?.lowStock || 0}</p>
              <p className="text-xs text-gray-500 mt-1">Stock faible</p>
            </div>
            <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-xl text-center">
              <p className="text-2xl font-bold text-blue-600">{counts.parents || 0}</p>
              <p className="text-xs text-gray-500 mt-1">Parents</p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}