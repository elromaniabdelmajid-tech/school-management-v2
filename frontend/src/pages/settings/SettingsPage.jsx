import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { User, Lock, Users, School, Save, Shield, Key } from 'lucide-react';
import { settingsService } from '../../services/settingsService';
import { useAuth } from '../../contexts/AuthContext';
import PageHeader from '../../components/common/PageHeader';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import toast from 'react-hot-toast';

export default function SettingsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('profile');
  const [profileForm, setProfileForm] = useState({ firstName: user?.firstName || '', lastName: user?.lastName || '', phone: user?.phone || '', email: user?.email || '' });
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });

  const { data: usersData } = useQuery({
    queryKey: ['users'],
    queryFn: () => settingsService.getUsers({ limit: 100 }),
    enabled: activeTab === 'users',
  });

  const { data: schoolData } = useQuery({
    queryKey: ['school-info'],
    queryFn: () => settingsService.getSchoolInfo(),
    enabled: activeTab === 'school',
  });

  const updateProfileMutation = useMutation({
    mutationFn: (d) => settingsService.updateProfile(d),
    onSuccess: () => toast.success('Profil mis à jour'),
  });

  const changePasswordMutation = useMutation({
    mutationFn: (d) => settingsService.changePassword(d),
    onSuccess: () => { toast.success('Mot de passe modifié'); setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' }); },
    onError: (e) => toast.error(e.response?.data?.message),
  });

  const toggleUserMutation = useMutation({
    mutationFn: (id) => settingsService.toggleUserStatus(id),
    onSuccess: () => { toast.success('Statut modifié'); queryClient.invalidateQueries(['users']); },
  });

  const tabs = [
    { id: 'profile', label: 'Profil', icon: User },
    { id: 'password', label: 'Sécurité', icon: Lock },
    { id: 'users', label: 'Utilisateurs', icon: Users },
    { id: 'school', label: 'Établissement', icon: School },
  ];

  const handlePasswordSubmit = () => {
    if (passwordForm.newPassword !== passwordForm.confirmPassword) return toast.error('Mots de passe différents');
    changePasswordMutation.mutate({ currentPassword: passwordForm.currentPassword, newPassword: passwordForm.newPassword });
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader title="Paramètres" description="Gérez votre compte et l'application" />

      {/* Tabs */}
      <div className="flex space-x-1 bg-gray-100 dark:bg-gray-800 rounded-xl p-1">
        {tabs.map(tab => {
          const Icon = tab.icon;
          return (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)}
              className={`flex-1 flex items-center justify-center space-x-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors ${activeTab === tab.id ? 'bg-white dark:bg-gray-700 shadow text-blue-600' : 'text-gray-500 hover:text-gray-700'}`}>
              <Icon className="h-4 w-4" /> <span className="hidden sm:inline">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Profil */}
      {activeTab === 'profile' && (
        <Card>
          <h3 className="font-semibold mb-6 flex items-center"><User className="h-5 w-5 mr-2" />Mon Profil</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-2xl">
            <div><label className="block text-sm font-medium mb-2">Prénom</label><input value={profileForm.firstName} onChange={e => setProfileForm({...profileForm, firstName: e.target.value})} className="w-full px-4 py-2 border rounded-lg dark:bg-gray-700" /></div>
            <div><label className="block text-sm font-medium mb-2">Nom</label><input value={profileForm.lastName} onChange={e => setProfileForm({...profileForm, lastName: e.target.value})} className="w-full px-4 py-2 border rounded-lg dark:bg-gray-700" /></div>
            <div><label className="block text-sm font-medium mb-2">Email</label><input type="email" value={profileForm.email} onChange={e => setProfileForm({...profileForm, email: e.target.value})} className="w-full px-4 py-2 border rounded-lg dark:bg-gray-700" /></div>
            <div><label className="block text-sm font-medium mb-2">Téléphone</label><input value={profileForm.phone} onChange={e => setProfileForm({...profileForm, phone: e.target.value})} className="w-full px-4 py-2 border rounded-lg dark:bg-gray-700" /></div>
          </div>
          <div className="mt-6"><Button onClick={() => updateProfileMutation.mutate(profileForm)} loading={updateProfileMutation.isLoading}><Save className="h-4 w-4 mr-2" />Enregistrer</Button></div>
        </Card>
      )}

      {/* Sécurité */}
      {activeTab === 'password' && (
        <Card>
          <h3 className="font-semibold mb-6 flex items-center"><Key className="h-5 w-5 mr-2" />Changer le mot de passe</h3>
          <div className="space-y-4 max-w-md">
            <div><label className="block text-sm font-medium mb-2">Mot de passe actuel</label><input type="password" value={passwordForm.currentPassword} onChange={e => setPasswordForm({...passwordForm, currentPassword: e.target.value})} className="w-full px-4 py-2 border rounded-lg dark:bg-gray-700" /></div>
            <div><label className="block text-sm font-medium mb-2">Nouveau mot de passe</label><input type="password" value={passwordForm.newPassword} onChange={e => setPasswordForm({...passwordForm, newPassword: e.target.value})} className="w-full px-4 py-2 border rounded-lg dark:bg-gray-700" /></div>
            <div><label className="block text-sm font-medium mb-2">Confirmer</label><input type="password" value={passwordForm.confirmPassword} onChange={e => setPasswordForm({...passwordForm, confirmPassword: e.target.value})} className="w-full px-4 py-2 border rounded-lg dark:bg-gray-700" /></div>
          </div>
          <div className="mt-6"><Button onClick={handlePasswordSubmit} loading={changePasswordMutation.isLoading}><Lock className="h-4 w-4 mr-2" />Modifier le mot de passe</Button></div>
        </Card>
      )}

      {/* Utilisateurs */}
      {activeTab === 'users' && (
        <Card padding={false}>
          <div className="p-4 border-b"><h3 className="font-semibold flex items-center"><Users className="h-5 w-5 mr-2" />Gestion des Utilisateurs</h3></div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead><tr className="border-b bg-gray-50 dark:bg-gray-800"><th className="px-6 py-3 text-left text-xs font-semibold uppercase">Utilisateur</th><th className="px-6 py-3 text-left text-xs font-semibold uppercase">Rôle</th><th className="px-6 py-3 text-left text-xs font-semibold uppercase">Statut</th><th className="px-6 py-3 text-left text-xs font-semibold uppercase">Dernière connexion</th><th className="px-6 py-3 text-left text-xs font-semibold uppercase">Action</th></tr></thead>
              <tbody className="divide-y">
                {usersData?.data?.users?.map(u => (
                  <tr key={u.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                    <td className="px-6 py-4"><p className="font-medium">{u.firstName} {u.lastName}</p><p className="text-xs text-gray-500">{u.email}</p></td>
                    <td className="px-6 py-4"><Badge variant={u.role === 'ADMIN' ? 'danger' : 'info'}>{u.role}</Badge></td>
                    <td className="px-6 py-4"><Badge variant={u.isActive ? 'success' : 'danger'}>{u.isActive ? 'Actif' : 'Inactif'}</Badge></td>
                    <td className="px-6 py-4 text-sm text-gray-500">{u.lastLogin ? new Date(u.lastLogin).toLocaleDateString('fr-FR') : 'Jamais'}</td>
                    <td className="px-6 py-4">
                      <Button size="sm" variant={u.isActive ? 'danger' : 'success'} onClick={() => toggleUserMutation.mutate(u.id)}>
                        {u.isActive ? 'Désactiver' : 'Activer'}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Établissement */}
      {activeTab === 'school' && (
        <Card>
          <h3 className="font-semibold mb-6 flex items-center"><School className="h-5 w-5 mr-2" />Informations de l'établissement</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            <div className="text-center p-6 bg-blue-50 dark:bg-blue-900/20 rounded-xl"><p className="text-3xl font-bold text-blue-600">{schoolData?.data?.totalStudents || 0}</p><p className="text-sm text-gray-500 mt-1">Élèves</p></div>
            <div className="text-center p-6 bg-green-50 dark:bg-green-900/20 rounded-xl"><p className="text-3xl font-bold text-green-600">{schoolData?.data?.totalTeachers || 0}</p><p className="text-sm text-gray-500 mt-1">Enseignants</p></div>
            <div className="text-center p-6 bg-purple-50 dark:bg-purple-900/20 rounded-xl"><p className="text-3xl font-bold text-purple-600">{schoolData?.data?.totalClasses || 0}</p><p className="text-sm text-gray-500 mt-1">Classes</p></div>
            <div className="text-center p-6 bg-orange-50 dark:bg-orange-900/20 rounded-xl"><p className="text-3xl font-bold text-orange-600">{schoolData?.data?.academicYear}</p><p className="text-sm text-gray-500 mt-1">Année scolaire</p></div>
          </div>
          <div className="mt-6 p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
            <p className="text-sm"><span className="font-medium">Application :</span> {schoolData?.data?.name} v{schoolData?.data?.version}</p>
          </div>
        </Card>
      )}
    </div>
  );
}