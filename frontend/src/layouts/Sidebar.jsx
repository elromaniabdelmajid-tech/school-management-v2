import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, GraduationCap, Users, UserPlus, School,
  BookOpen, UserCheck, Calendar, ClipboardCheck, FileText,
  DollarSign, Truck, Utensils, Package, Briefcase, BarChart3,
  Settings, ChevronLeft, ChevronRight,
} from 'lucide-react';

const menuItems = [
  {
    title: 'PRINCIPAL',
    items: [
      { name: 'Tableau de bord', icon: LayoutDashboard, path: '/' },
      { name: 'Statistiques', icon: BarChart3, path: '/statistics' },
    ]
  },
  {
    title: 'ACADÉMIQUE',
    items: [
      { name: 'Élèves', icon: GraduationCap, path: '/students' },
      { name: 'Parents', icon: Users, path: '/parents' },
      { name: 'Inscriptions', icon: UserPlus, path: '/enrollments' },
      { name: 'Classes', icon: School, path: '/classes' },
      { name: 'Matières', icon: BookOpen, path: '/subjects' },
      { name: 'Enseignants', icon: UserCheck, path: '/teachers' },
    ]
  },
  {
    title: 'GESTION',
    items: [
      { name: 'Emploi du temps', icon: Calendar, path: '/schedule' },
      { name: 'Notes', icon: ClipboardCheck, path: '/grades' },
      { name: 'Bulletins', icon: FileText, path: '/reports' },
      { name: 'Paiements', icon: DollarSign, path: '/payments' },
    ]
  },
  {
    title: 'SERVICES',
    items: [
      { name: 'Transport', icon: Truck, path: '/transport' },
      { name: 'Cantine', icon: Utensils, path: '/cantine' },
      { name: 'Stock', icon: Package, path: '/stock' },
    ]
  },
  {
    title: 'ADMINISTRATION',
    items: [
      { name: 'Personnel', icon: Briefcase, path: '/staff' },
      { name: 'Paramètres', icon: Settings, path: '/settings' },
    ]
  }
];

export default function Sidebar({ isOpen, onToggle }) {
  const location = useLocation();

  return (
    <>
      {isOpen && (
  <div className="flex items-center space-x-2">
    <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center shadow-md">
      <School className="h-5 w-5 text-white" />
    </div>
    <span className="text-lg font-bold bg-gradient-to-r from-blue-600 to-blue-800 bg-clip-text text-transparent">
      SchoolPro
    </span>
  </div>
)}

      <aside
        className={`fixed top-0 left-0 h-full bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 z-30 transition-all duration-300 ${
          isOpen ? 'w-64' : 'w-20'
        }`}
      >
        <div className="h-16 flex items-center justify-between px-4 border-b border-gray-200 dark:border-gray-700">
          {isOpen && (
            <div className="flex items-center space-x-2">
              <School className="h-8 w-8 text-blue-600" />
              <span className="text-xl font-bold text-gray-900 dark:text-white">
                SchoolPro
              </span>
            </div>
          )}
          <button
            onClick={onToggle}
            className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
          >
            {isOpen ? <ChevronLeft className="h-5 w-5" /> : <ChevronRight className="h-5 w-5" />}
          </button>
        </div>

        <nav className="mt-4 px-3 space-y-6 overflow-y-auto scrollbar-thin" style={{ maxHeight: 'calc(100vh - 5rem)' }}>
          {menuItems.map((group, idx) => (
            <div key={idx}>
              {isOpen && (
                <h3 className="px-3 text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-2">
                  {group.title}
                </h3>
              )}
              <div className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = location.pathname === item.path;
                  
                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      className={`flex items-center px-3 py-2 rounded-lg transition-colors duration-150 group relative ${
                        isActive
                          ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400'
                          : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'
                      }`}
                    >
                      <Icon className={`h-5 w-5 flex-shrink-0 ${isActive ? 'text-blue-600 dark:text-blue-400' : ''}`} />
                      {isOpen && <span className="ml-3 text-sm font-medium">{item.name}</span>}
                      {!isOpen && (
                        <div className="absolute left-full ml-2 px-2 py-1 bg-gray-900 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-50">
                          {item.name}
                        </div>
                      )}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </aside>
    </>
  );
}