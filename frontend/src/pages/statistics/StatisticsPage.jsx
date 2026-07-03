import { useQuery } from '@tanstack/react-query';
import { GraduationCap, Users, DollarSign, TrendingUp, School, BookOpen, Briefcase } from 'lucide-react';
import { statisticsService } from '../../services/statisticsService';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import StatCard from '../../components/common/StatCard';
import Badge from '../../components/common/Badge';
import { formatCurrency } from '../../utils/helpers';

export default function StatisticsPage() {
  const { data: dashData } = useQuery({
    queryKey: ['stats-dashboard'],
    queryFn: () => statisticsService.getDashboard(),
  });

  const { data: academicData } = useQuery({
    queryKey: ['stats-academic'],
    queryFn: () => statisticsService.getAcademic(),
  });

  const { data: financialData } = useQuery({
    queryKey: ['stats-financial'],
    queryFn: () => statisticsService.getFinancial(),
  });

  const d = dashData?.data || {};
  const a = academicData?.data || {};
  const f = financialData?.data || {};

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader title="Statistiques" description="Vue d'ensemble de l'établissement" />

      {/* Compteurs */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
        <StatCard title="Élèves" value={d.counts?.students || 0} icon={GraduationCap} color="blue" />
        <StatCard title="Enseignants" value={d.counts?.teachers || 0} icon={Users} color="green" />
        <StatCard title="Parents" value={d.counts?.parents || 0} icon={Users} color="purple" />
        <StatCard title="Classes" value={d.counts?.classes || 0} icon={School} color="orange" />
        <StatCard title="Matières" value={d.counts?.subjects || 0} icon={BookOpen} color="pink" />
        <StatCard title="Personnel" value={d.counts?.staff || 0} icon={Briefcase} color="indigo" />
        <StatCard title="Revenus" value={formatCurrency(d.financial?.totalAmount || 0)} icon={DollarSign} color="blue" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Répartition par genre */}
        <Card>
          <h3 className="font-semibold mb-4">Répartition Élèves par Genre</h3>
          <div className="flex items-center justify-center space-x-8">
            <div className="text-center">
              <div className="h-24 w-24 rounded-full bg-blue-100 flex items-center justify-center mx-auto">
                <span className="text-3xl font-bold text-blue-600">{d.demographics?.studentsByGender?.male || 0}</span>
              </div>
              <p className="mt-2 font-medium">Garçons</p>
            </div>
            <div className="text-center">
              <div className="h-24 w-24 rounded-full bg-pink-100 flex items-center justify-center mx-auto">
                <span className="text-3xl font-bold text-pink-600">{d.demographics?.studentsByGender?.female || 0}</span>
              </div>
              <p className="mt-2 font-medium">Filles</p>
            </div>
          </div>
        </Card>

        {/* Répartition par classe */}
        <Card>
          <h3 className="font-semibold mb-4">Élèves par Classe</h3>
          <div className="space-y-3">
            {d.demographics?.studentsByClass?.slice(0, 8).map((c, i) => (
              <div key={i} className="flex items-center justify-between">
                <span className="text-sm">{c.name}</span>
                <div className="flex items-center space-x-2">
                  <div className="w-32 bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                    <div className="bg-blue-600 h-2 rounded-full" style={{ width: `${Math.min(100, (c.count / 40) * 100)}%` }} />
                  </div>
                  <span className="text-sm font-medium w-8 text-right">{c.count}</span>
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Statistiques académiques */}
        <Card>
          <h3 className="font-semibold mb-4">Performances Académiques</h3>
          <div className="grid grid-cols-3 gap-4 mb-6">
            <div className="text-center p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
              <p className="text-2xl font-bold text-blue-600">{a.globalAverage || '--'}</p>
              <p className="text-xs text-gray-500">Moyenne générale</p>
            </div>
            <div className="text-center p-4 bg-green-50 dark:bg-green-900/20 rounded-lg">
              <p className="text-2xl font-bold text-green-600">{a.successRate || 0}%</p>
              <p className="text-xs text-gray-500">Taux réussite</p>
            </div>
            <div className="text-center p-4 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
              <p className="text-2xl font-bold text-purple-600">{a.excellentRate || 0}%</p>
              <p className="text-xs text-gray-500">Mentions TB</p>
            </div>
          </div>
          <div className="space-y-2">
            {a.classStats?.slice(0, 6).map((c, i) => (
              <div key={i} className="flex items-center justify-between text-sm">
                <span>{c.className}</span>
                <span className={`font-medium ${c.average >= 10 ? 'text-green-600' : 'text-red-600'}`}>
                  {c.average || '--'}/20
                </span>
              </div>
            ))}
          </div>
        </Card>

        {/* Statistiques financières */}
        <Card>
          <h3 className="font-semibold mb-4">Finances</h3>
          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="text-center p-4 bg-green-50 dark:bg-green-900/20 rounded-lg">
              <p className="text-2xl font-bold text-green-600">{formatCurrency(f.totalAmount || 0)}</p>
              <p className="text-xs text-gray-500">Total collecté</p>
            </div>
            <div className="text-center p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
              <p className="text-2xl font-bold text-blue-600">{f.totalCount || 0}</p>
              <p className="text-xs text-gray-500">Paiements</p>
            </div>
          </div>
          <div className="space-y-2">
            {f.byType?.map((t, i) => (
              <div key={i} className="flex items-center justify-between text-sm">
                <span>{t.type}</span>
                <span className="font-medium">{formatCurrency(t._sum.amount || 0)}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Dernières activités */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <h3 className="font-semibold mb-4">Derniers Paiements</h3>
          <div className="space-y-2">
            {d.financial?.recentPayments?.map((p, i) => (
              <div key={i} className="flex items-center justify-between text-sm py-2 border-b last:border-0">
                <div>
                  <p className="font-medium">{p.student?.firstName} {p.student?.lastName}</p>
                  <p className="text-xs text-gray-500">{new Date(p.createdAt).toLocaleDateString('fr-FR')}</p>
                </div>
                <Badge variant={p.status === 'PAID' ? 'success' : 'warning'}>
                  {formatCurrency(p.amount)}
                </Badge>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <h3 className="font-semibold mb-4">Dernières Inscriptions</h3>
          <div className="space-y-2">
            {d.enrollments?.recent?.map((e, i) => (
              <div key={i} className="flex items-center justify-between text-sm py-2 border-b last:border-0">
                <div>
                  <p className="font-medium">{e.student?.firstName} {e.student?.lastName}</p>
                  <p className="text-xs text-gray-500">{e.academicYear}</p>
                </div>
                <Badge variant={e.status === 'ACTIVE' ? 'success' : e.status === 'PENDING' ? 'warning' : 'default'}>
                  {e.status}
                </Badge>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}