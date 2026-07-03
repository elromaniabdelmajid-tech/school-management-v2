import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { FileText, Download, Printer, Eye } from 'lucide-react';
import { reportService } from '../../services/reportService';
import { classService } from '../../services/classService';
import { studentService } from '../../services/studentService';
import PageHeader from '../../components/common/PageHeader';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import toast from 'react-hot-toast';

export default function ReportsList() {
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedStudent, setSelectedStudent] = useState('');
  const [semester, setSemester] = useState('1');
  const [showReport, setShowReport] = useState(false);
  const [reportData, setReportData] = useState(null);

  const { data: classesData } = useQuery({
    queryKey: ['classes-all'],
    queryFn: () => classService.getAll({ limit: 100 }),
  });

  const { data: studentsData } = useQuery({
    queryKey: ['students-by-class', selectedClass],
    queryFn: () => studentService.getAll({ classId: selectedClass, limit: 200 }),
    enabled: !!selectedClass,
  });

  const { data: classReport } = useQuery({
    queryKey: ['class-report', selectedClass, semester],
    queryFn: () => reportService.getClassReport(selectedClass, { semester }),
    enabled: !!selectedClass,
  });

  const handleViewReport = async () => {
    if (!selectedStudent) return toast.error('Sélectionnez un élève');
    try {
      const data = await reportService.getStudentReport(selectedStudent, { semester });
      setReportData(data.data);
      setShowReport(true);
    } catch (e) {
      toast.error('Erreur lors du chargement du bulletin');
    }
  };

  const handleDownloadPdf = async () => {
    if (!selectedStudent) return toast.error('Sélectionnez un élève');
    try {
      const blob = await reportService.generatePdf(selectedStudent, { semester });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `bulletin-${selectedStudent}.pdf`;
      link.click();
      toast.success('Bulletin téléchargé');
    } catch (e) {
      toast.error('Erreur lors du téléchargement');
    }
  };

  const mentionColor = (mention) => {
    if (mention === 'Très Bien') return 'text-green-600';
    if (mention === 'Bien') return 'text-blue-600';
    if (mention === 'Assez Bien') return 'text-teal-600';
    if (mention === 'Passable') return 'text-yellow-600';
    return 'text-red-600';
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Bulletins Scolaires"
        description="Consultez et téléchargez les bulletins"
      />

      {/* Filtres */}
      <Card>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium mb-2">Classe</label>
            <select value={selectedClass} onChange={(e) => { setSelectedClass(e.target.value); setSelectedStudent(''); }}
              className="w-full px-4 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600">
              <option value="">Sélectionner</option>
              {classesData?.data?.classes?.map(c => (
                <option key={c.id} value={c.id}>{c.name} - {c.level}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">Élève</label>
            <select value={selectedStudent} onChange={(e) => setSelectedStudent(e.target.value)}
              className="w-full px-4 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600"
              disabled={!selectedClass}>
              <option value="">Sélectionner</option>
              {studentsData?.data?.students?.map(s => (
                <option key={s.id} value={s.id}>{s.firstName} {s.lastName}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">Semestre</label>
            <select value={semester} onChange={(e) => setSemester(e.target.value)}
              className="w-full px-4 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600">
              <option value="1">Semestre 1</option>
              <option value="2">Semestre 2</option>
              <option value="3">Semestre 3</option>
            </select>
          </div>
          <div className="flex items-end space-x-2">
            <Button size="sm" onClick={handleViewReport}>
              <Eye className="h-4 w-4 mr-1" /> Voir
            </Button>
            <Button size="sm" variant="outline" onClick={handleDownloadPdf}>
              <Download className="h-4 w-4 mr-1" /> PDF
            </Button>
          </div>
        </div>
      </Card>

      {/* Résumé classe */}
      {classReport?.data && (
        <Card>
          <h3 className="font-semibold mb-4">Résumé de la classe - Semestre {semester}</h3>
          <p className="text-sm text-gray-500 mb-4">
            Moyenne de classe : <span className="font-bold text-lg">{classReport.data.classAverage}/20</span>
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-2">Élève</th>
                  <th className="text-center py-2">Moyenne</th>
                  <th className="text-center py-2">Mention</th>
                  <th className="text-center py-2">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {classReport.data.students.map((s, i) => (
                  <tr key={s.student.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                    <td className="py-2">{s.student.firstName} {s.student.lastName}</td>
                    <td className="text-center font-medium">{s.average ? `${s.average}/20` : '--'}</td>
                    <td className={`text-center font-medium ${mentionColor(s.mention)}`}>{s.mention || '--'}</td>
                    <td className="text-center">
                      <button onClick={() => { setSelectedStudent(s.student.id); handleViewReport(); }}
                        className="text-blue-600 hover:underline text-xs">Voir</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Modal Bulletin */}
      <Modal
        isOpen={showReport}
        onClose={() => setShowReport(false)}
        title="Bulletin Scolaire"
        size="lg"
        footer={<Button variant="secondary" onClick={() => setShowReport(false)}>Fermer</Button>}
      >
        {reportData && (
          <div className="space-y-4">
            <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
              <p className="font-bold text-lg">{reportData.student.firstName} {reportData.student.lastName}</p>
              <p className="text-sm">ID : {reportData.student.studentId}</p>
              <p className="text-sm">Classe : {reportData.student.className}</p>
              <p className="text-sm">Semestre : {reportData.semester}</p>
            </div>

            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-2">Matière</th>
                  <th className="text-center py-2">Coef</th>
                  <th className="text-center py-2">Moyenne</th>
                  <th className="text-center py-2">Mention</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {reportData.subjects?.map((s, i) => (
                  <tr key={i}>
                    <td className="py-2">{s.name}</td>
                    <td className="text-center">{s.coefficient}</td>
                    <td className="text-center font-medium">{s.average !== null ? `${s.average}/20` : '--'}</td>
                    <td className={`text-center ${mentionColor(s.mention)}`}>{s.mention || '--'}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg text-center">
              <p className="text-sm">Moyenne Générale</p>
              <p className="text-3xl font-bold text-blue-600">{reportData.overallAverage}/20</p>
              <p className={`text-lg font-semibold ${mentionColor(reportData.mention)}`}>{reportData.mention}</p>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}