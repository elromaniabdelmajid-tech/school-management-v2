import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2, Save, Clock } from 'lucide-react';
import { scheduleService } from '../../services/scheduleService';
import { classService } from '../../services/classService';
import { subjectService } from '../../services/subjectService';
import PageHeader from '../../components/common/PageHeader';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';
import toast from 'react-hot-toast';

const DAYS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
const HOURS = ['08:00', '09:00', '10:00', '11:00', '12:00', '14:00', '15:00', '16:00', '17:00'];

export default function ScheduleList() {
  const queryClient = useQueryClient();
  const [selectedClass, setSelectedClass] = useState('');
  const [editingSlot, setEditingSlot] = useState(null);
  const [slotForm, setSlotForm] = useState({ subjectId: '', room: '' });

  const { data: classesData } = useQuery({ queryKey: ['classes-all'], queryFn: () => classService.getAll({ limit: 100 }) });
  const { data: subjectsData } = useQuery({ queryKey: ['subjects-by-class', selectedClass], queryFn: () => subjectService.getAll({ classId: selectedClass, limit: 50 }), enabled: !!selectedClass });
  const { data: scheduleData, refetch } = useQuery({ queryKey: ['schedule', selectedClass], queryFn: () => scheduleService.getByClass(selectedClass), enabled: !!selectedClass });

  const createMutation = useMutation({
    mutationFn: (data) => scheduleService.create(data),
    onSuccess: () => { toast.success('Créneau ajouté'); refetch(); setEditingSlot(null); },
    onError: (e) => toast.error(e.response?.data?.message || 'Erreur'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => scheduleService.delete(id),
    onSuccess: () => { toast.success('Créneau supprimé'); refetch(); },
  });

  const getSlotForCell = (dayIndex, hour) => {
    return scheduleData?.data?.schedules?.find(s => s.dayOfWeek === dayIndex + 1 && s.startTime === hour);
  };

  const handleCellClick = (dayIndex, hour) => {
    if (getSlotForCell(dayIndex, hour)) return;
    setEditingSlot({ dayOfWeek: dayIndex + 1, startTime: hour, endTime: HOURS[HOURS.indexOf(hour) + 1] || '18:00' });
    setSlotForm({ subjectId: '', room: '' });
  };

  const handleAddSlot = () => {
    if (!slotForm.subjectId) return toast.error('Sélectionnez une matière');
    createMutation.mutate({
      classId: selectedClass, subjectId: slotForm.subjectId,
      dayOfWeek: editingSlot.dayOfWeek, startTime: editingSlot.startTime,
      endTime: editingSlot.endTime, room: slotForm.room
    });
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader title="Emploi du temps" description="Gérez les emplois du temps par classe" />
      <Card>
        <div className="w-64">
          <label className="block text-sm font-medium mb-2">Classe</label>
          <select value={selectedClass} onChange={(e) => setSelectedClass(e.target.value)}
            className="w-full px-4 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600">
            <option value="">Sélectionner</option>
            {classesData?.data?.classes?.map(c => <option key={c.id} value={c.id}>{c.name} - {c.level}</option>)}
          </select>
        </div>
      </Card>

      {selectedClass && (
        <Card padding={false}>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr>
                  <th className="p-3 border bg-gray-50 dark:bg-gray-800 w-20"><Clock className="h-4 w-4 mx-auto" /></th>
                  {DAYS.map(day => <th key={day} className="p-3 border bg-gray-50 dark:bg-gray-800 font-semibold text-sm">{day}</th>)}
                </tr>
              </thead>
              <tbody>
                {HOURS.map((hour, i) => (i < HOURS.length - 1 && (
                  <tr key={hour}>
                    <td className="p-2 border text-center text-xs text-gray-500">{hour}-{HOURS[i + 1]}</td>
                    {DAYS.map((_, dayIndex) => {
                      const slot = getSlotForCell(dayIndex, hour);
                      return (
                        <td key={dayIndex} className={`p-1 border h-16 align-top cursor-pointer transition-colors ${slot ? '' : 'hover:bg-blue-50 dark:hover:bg-blue-900/10'}`} onClick={() => handleCellClick(dayIndex, hour)}>
                          {slot ? (
                            <div className="h-full rounded p-1 text-xs relative group" style={{ backgroundColor: slot.subject?.color || '#3b82f6' }}>
                              <p className="font-bold text-white truncate">{slot.subject?.name}</p>
                              <p className="text-white text-opacity-80 truncate">{slot.subject?.code}</p>
                              {slot.room && <p className="text-white text-opacity-60">{slot.room}</p>}
                              <button onClick={(e) => { e.stopPropagation(); deleteMutation.mutate(slot.id); }} className="absolute top-0 right-0 p-0.5 bg-red-500 text-white rounded-bl opacity-0 group-hover:opacity-100 transition-opacity">
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </div>
                          ) : null}
                        </td>
                      );
                    })}
                  </tr>
                )))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {editingSlot && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center" onClick={() => setEditingSlot(null)}>
          <div className="bg-white dark:bg-gray-800 rounded-xl p-6 w-96 shadow-xl" onClick={e => e.stopPropagation()}>
            <h3 className="font-bold text-lg mb-4">Ajouter un créneau - {DAYS[editingSlot.dayOfWeek - 1]} {editingSlot.startTime}</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Matière</label>
                <select value={slotForm.subjectId} onChange={(e) => setSlotForm({ ...slotForm, subjectId: e.target.value })}
                  className="w-full px-4 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600">
                  <option value="">Sélectionner</option>
                  {subjectsData?.data?.subjects?.map(s => <option key={s.id} value={s.id}>{s.name} ({s.code})</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Salle</label>
                <input value={slotForm.room} onChange={(e) => setSlotForm({ ...slotForm, room: e.target.value })}
                  className="w-full px-4 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600" placeholder="A101" />
              </div>
              <div className="flex justify-end space-x-2">
                <Button variant="secondary" onClick={() => setEditingSlot(null)}>Annuler</Button>
                <Button onClick={handleAddSlot} loading={createMutation.isLoading}><Save className="h-4 w-4 mr-1" /> Ajouter</Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}