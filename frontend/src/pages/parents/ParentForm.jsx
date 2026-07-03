import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { ArrowLeft, Save } from 'lucide-react';
import { parentService } from '../../services/parentService';
import PageHeader from '../../components/common/PageHeader';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';
import toast from 'react-hot-toast';

export default function ParentForm() {
  const { id } = useParams();
  const isEdit = !!id;
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm();

  const { data: parentData } = useQuery({
    queryKey: ['parent', id],
    queryFn: () => parentService.getById(id),
    enabled: isEdit,
  });

  useEffect(() => {
    if (parentData?.data) {
      const p = parentData.data;
      reset({
        firstName: p.firstName,
        lastName: p.lastName,
        email: p.user?.email || '',
        phone: p.phone || '',
        address: p.address || '',
        profession: p.profession || '',
      });
    }
  }, [parentData, reset]);

  const createMutation = useMutation({
    mutationFn: (data) => parentService.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries(['parents']);
      toast.success('Parent créé avec succès');
      navigate('/parents');
    },
    onError: (error) => toast.error(error.response?.data?.message || 'Erreur lors de la création'),
  });

  const updateMutation = useMutation({
    mutationFn: (data) => parentService.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['parents']);
      toast.success('Parent mis à jour avec succès');
      navigate('/parents');
    },
    onError: (error) => toast.error(error.response?.data?.message || 'Erreur lors de la mise à jour'),
  });

  const onSubmit = async (data) => {
    if (isEdit) {
      await updateMutation.mutateAsync(data);
    } else {
      await createMutation.mutateAsync(data);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title={isEdit ? 'Modifier le parent' : 'Nouveau parent'}
        actions={
          <Button variant="secondary" size="sm" onClick={() => navigate('/parents')}>
            <ArrowLeft className="h-4 w-4 mr-2" /> Retour
          </Button>
        }
      />

      <form onSubmit={handleSubmit(onSubmit)}>
        <Card>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Prénom *</label>
              <input {...register('firstName', { required: 'Le prénom est requis' })}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white" />
              {errors.firstName && <p className="mt-1 text-sm text-red-500">{errors.firstName.message}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Nom *</label>
              <input {...register('lastName', { required: 'Le nom est requis' })}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white" />
              {errors.lastName && <p className="mt-1 text-sm text-red-500">{errors.lastName.message}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Email</label>
              <input type="email" {...register('email')}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white" />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Mot de passe {!isEdit && '*'}
              </label>
              <input type="password" {...register('password', { required: !isEdit ? 'Le mot de passe est requis' : false })}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                placeholder={isEdit ? 'Laisser vide pour ne pas changer' : 'Mot de passe'} />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Téléphone</label>
              <input {...register('phone')}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white" />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Profession</label>
              <input {...register('profession')}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                placeholder="Profession du parent" />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Adresse</label>
              <textarea {...register('address')} rows={3}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                placeholder="Adresse complète" />
            </div>
          </div>

          <div className="mt-6 flex justify-end space-x-3 border-t border-gray-200 dark:border-gray-700 pt-6">
            <Button type="button" variant="secondary" onClick={() => navigate('/parents')}>Annuler</Button>
            <Button type="submit" loading={isSubmitting}>
              <Save className="h-4 w-4 mr-2" />
              {isEdit ? 'Mettre à jour' : 'Créer le parent'}
            </Button>
          </div>
        </Card>
      </form>
    </div>
  );
}