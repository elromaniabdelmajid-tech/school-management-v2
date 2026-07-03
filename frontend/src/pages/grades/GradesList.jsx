import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Save } from 'lucide-react';
import { gradeService } from '../../services/gradeService';
import { classService } from '../../services/classService';
import { subjectService } from '../../services/subjectService';
import PageHeader from '../../components/common/PageHeader';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';
import toast from 'react-hot-toast';

export default function GradesList() {
  const queryClient = useQueryClient();
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('');
  const [selectedSemester, setSelectedSemester] = useState('1');
  const [gradeType, setGradeType] = useState('EXAM');
  const [gradesInput, setGradesInput] = useState({});

  const { data: classesData } = useQuery({
    queryKey: ['classes-all'],
    queryFn: () => classService.getAll({ limit: 100 }),
  });

  const { data: subjectsData } = useQuery({
    queryKey: ['subjects-by-class', selectedClass],
    queryFn: () => subjectService.getByClass(selectedClass),
    enabled: !!selectedClass,
  });

  const { data: studentsData } = useQuery({
    queryKey: ['students-by-class', selectedClass],
    queryFn: () => classService.getStudents(selectedClass),
    enabled: !!selectedClass,
  });

  const saveMutation = useMutation({
    mutationFn: (grades) => gradeService.createBulk(grades),
    onSuccess: () => {
      toast.success('Notes enregistrées !');
      queryClient.invalidateQueries(['grades-class']);
      setGradesInput({});
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Erreur'),
  });

  const handleGradeChange = (studentId, value) => {
    setGradesInput(prev => ({ ...prev, [studentId]: value }));
  };

  const handleSave = () => {
    if (!selectedSubject) return toast.error('Sélectionnez une matière');
    const grades = Object.entries(gradesInput)
      .filter(([_, v]) => v !== '' && !isNaN(v))
      .map(([studentId, value]) => ({
        studentId,
        subjectId: selectedSubject,
        value: parseFloat(value),
        type: gradeType,
        semester: parseInt(selectedSemester),
      }));

    if (grades.length === 0) return toast.error('Aucune note à enregistrer');
    saveMutation.mutate(grades);
  };

  const students = studentsData?.data || [];
  const avg = students.length > 0
    ? (students.reduce((sum, s) => sum + (parseFloat(gradesInput[s.id]) || 0), 0) / students.length).toFixed(2)
    : '--';

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader title="Saisie des Notes" description="Gérez les notes par classe et matière" />

      <Card>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium mb-2">Classe</label>
            <select value={selectedClass} onChange={e => { setSelectedClass(e.target.value); setSelectedSubject(''); setGradesInput({}); }}
              className="w-full px-4 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600">
              <option value="">Sélectionner</option>
              {classesData?.data?.classes?.map(c => <option key={c.id} value={c.id}>{c.name} - {c.level}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">Matière</label>
            <select value={selectedSubject} onChange={e => setSelectedSubject(e.target.value)}
              className="w-full px-4 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600" disabled={!selectedClass}>
              <option value="">Sélectionner</option>
              {subjectsData?.data?.map(s => <option key={s.id} value={s.id}>{s.name} (coef {s.coefficient})</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">Semestre</label>
            <select value={selectedSemester} onChange={e => setSelectedSemester(e.target.value)}
              className="w-full px-4 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600">
              <option value="1">Semestre 1</option>
              <option value="2">Semestre 2</option>
              <option value="3">Semestre 3</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">Type</label>
            <select value={gradeType} onChange={e => setGradeType(e.target.value)}
              className="w-full px-4 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600">
              <option value="EXAM">Examen</option>
              <option value="TEST">Contrôle</option>
              <option value="HOMEWORK">Devoir</option>
            </select>
          </div>
        </div>
      </Card>

      {selectedSubject && students.length > 0 && (
        <Card padding={false}>
          <div className="p-4 border-b flex justify-between items-center">
            <h3 className="font-semibold">{students.length} élèves <span className="ml-4 text-sm font-normal text-gray-500">Moyenne: <span className="font-bold text-blue-600">{avg}/20</span></span></h3>
            <Button size="sm" onClick={handleSave} loading={saveMutation.isLoading}><Save className="h-4 w-4 mr-2" />Enregistrer</Button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b bg-gray-50 dark:bg-gray-800">
                  <th className="px-6 py-3 text-left text-xs font-semibold uppercase">N°</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold uppercase">Élève</th>
                  <th className="px-6 py-3 text-center text-xs font-semibold uppercase">Note /20</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {students.map((s, i) => (
                  <tr key={s.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                    <td className="px-6 py-3 text-sm">{i + 1}</td>
                    <td className="px-6 py-3 text-sm font-medium">{s.firstName} {s.lastName}</td>
                    <td className="px-6 py-3 text-center">
                      <input type="number" min="0" max="20" step="0.5" value={gradesInput[s.id] || ''}
                        onChange={e => handleGradeChange(s.id, e.target.value)}
                        className="w-20 px-3 py-1.5 border rounded-lg text-center dark:bg-gray-700 dark:border-gray-600" placeholder="--" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {selectedSubject && students.length === 0 && (
        <Card><p className="text-center text-gray-500 py-8">Aucun élève dans cette classe</p></Card>
      )}
    </div>
  );
}