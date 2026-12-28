import AddBudgetModal from '@/components/AddBudgetModal';
import { AddTaskModal } from '@/components/AddTaskModal';
import { AvisoCarga } from '@/components/AvisoCarga';
import { useBanda } from '@/components/Banda';
import EditBudgetProgressModal from '@/components/EditBudgetProgressModal';
import EditGoalProgressModal from '@/components/EditGoalProgressModal';
import GoalModal from '@/components/GoalModal';
import { TaskDetailModal } from '@/components/TaskDetailModal';
import { TaskItem } from '@/components/TaskItem';
import { Bloque, Boton, Cargando, Fila, Medidor, Nota, Pagina, Partes, Seccion, Vacio } from '@/components/ui';
import { appTheme, formatCurrency } from '@/constants/appTheme';
import { useBudgets } from '@/hooks/useBudgets';
import { useGoals } from '@/hooks/useGoals';
import { useTasks } from '@/hooks/useTasks';
import { usadoDe } from '@/lib/presupuesto';
import { BudgetCreateData, BudgetUpdateData } from '@/types/budget';
import { GoalCreateData, GoalUpdateData } from '@/types/goal';
import React, { useState } from 'react';

const VISTAS = [['budgets', 'Presupuestos'], ['goals', 'Metas'], ['tasks', 'Tareas']] as const;
const { colors } = appTheme;

export default function BudgetsScreen() {
  const [activeTab, setActiveTab] = useState<'budgets' | 'goals' | 'tasks'>('budgets');
  const [budgetModalVisible, setBudgetModalVisible] = useState(false);
  const [goalModalVisible, setGoalModalVisible] = useState(false);
  const [taskModalVisible, setTaskModalVisible] = useState(false);
  const [taskDetailModalVisible, setTaskDetailModalVisible] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [selectedBudget, setSelectedBudget] = useState<any | null>(null);
  const [editProgressModalVisible, setEditProgressModalVisible] = useState(false);
  const [selectedGoal, setSelectedGoal] = useState<any | null>(null);
  const [editGoalModalVisible, setEditGoalModalVisible] = useState(false);

  const { budgets, loading: budgetsLoading, error: budgetsError, createBudget, updateBudget, fetchBudgets } = useBudgets();
  const { goals, loading: goalsLoading, error: goalsError, createGoal, updateGoal, fetchGoals } = useGoals();
  const { tasks, loading: tasksLoading, error: tasksError, createTask, fetchTasks } = useTasks();

  const total = budgets.reduce((s, b) => s + b.presupuesto, 0);
  const gastado = budgets.reduce((s, b) => s + usadoDe(b), 0);
  const cumplidas = goals.filter((g) => (g.progreso || 0) >= 100).length;
  const pendientes = tasks.filter((t) => !t.isCompleted).length;
  useBanda('budgets', {
    budgets: budgetsError || (budgetsLoading && !budgets.length) ? null : { rotulo: 'Te queda por gastar', cifra: formatCurrency(total - gastado), nota: `de ${formatCurrency(total)} presupuestados` },
    goals: goalsError || (goalsLoading && !goals.length) ? null : { rotulo: 'Metas cumplidas', cifra: `${cumplidas} de ${goals.length}`, nota: '' },
    tasks: tasksError || (tasksLoading && !tasks.length) ? null : { rotulo: 'Tareas por hacer', cifra: String(pendientes), nota: `${tasks.length - pendientes} terminadas` },
  }[activeTab]);

  // Si algo falla, el error llega al formulario: lo explica y se queda abierto con lo escrito.
  const handleCreateBudget = async (budgetData: BudgetCreateData) => {
    await createBudget(budgetData);
    alert('Presupuesto creado exitosamente');
  };

  const handleCreateGoal = async (goalData: GoalCreateData) => {
    await createGoal(goalData);
    alert('Meta creada exitosamente');
  };

  const handleCreateTask = async (taskData: { title: string; type: string; presupuestoId: number; userIds: number[] }) => {
    await createTask(taskData.title, taskData.type, taskData.presupuestoId, taskData.userIds);
    alert('Tarea creada exitosamente');
  };

  const handleCompleteTask = async () => {
    await Promise.all([fetchTasks(), fetchBudgets()]);
  };

  // El gasto del avance lo crea la API al guardar el porcentaje: aquí no se crea otro.
  const handleUpdateBudgetProgress = async (budgetId: number, data: BudgetUpdateData) => {
    await updateBudget(budgetId, data);
    alert('Progreso actualizado');
  };

  const handleBudgetPress = (budget: any) => {
    setSelectedBudget(budget);
    setEditProgressModalVisible(true);
  };

  const handleUpdateGoal = async (goalId: number, data: GoalUpdateData) => {
    // La API puede cobrar el avance al presupuesto: sin releerlo, su próximo descuento se calcularía mal.
    await updateGoal(goalId, data).finally(() => { void fetchBudgets(); });
  };

  const openEditGoal = (goal: any) => {
    setSelectedGoal(goal);
    setEditGoalModalVisible(true);
  };

  const abrirTarea = (id: string) => {
    setSelectedTaskId(id);
    setTaskDetailModalVisible(true);
  };

  const crear = (titulo: string, abrir: (v: boolean) => void) => <Boton compacto testID="crear" titulo={titulo} onPress={() => abrir(true)} />;
  const refrescar = () => Promise.all([fetchBudgets(), fetchGoals(), fetchTasks()]);

  return (
    <>
      <Pagina alRefrescar={refrescar}>
        <Partes opciones={VISTAS} valor={activeTab} onCambio={setActiveTab} />

        {activeTab === 'budgets' && (
          <Seccion titulo="Lo que has previsto" accion={crear('Crear presupuesto', setBudgetModalVisible)}>
            {budgetsError ? <AvisoCarga motivo={budgetsError} onReintentar={fetchBudgets} /> : null}
            {budgets.length > 0 ? (
              <Bloque>
                {budgets.map((b, i) => {
                  const usado = usadoDe(b);
                  const queda = b.presupuesto - usado;
                  return (
                    <Fila
                      key={b.id}
                      primera={i === 0}
                      titulo={b.name}
                      nota={queda > 0 ? `Quedan ${formatCurrency(queda)}` : queda < 0 ? `Te has pasado ${formatCurrency(-queda)}` : 'Gastado entero'}
                      valor={formatCurrency(b.presupuesto)}
                      onPress={() => handleBudgetPress(b)}
                    >
                      <Medidor valor={usado / b.presupuesto} etiqueta={`Gastado de ${b.name}`} color={queda < 0 ? colors.gasto : undefined} />
                      <Nota>{`${formatCurrency(usado)} gastados`}</Nota>
                    </Fila>
                  );
                })}
              </Bloque>
            ) : budgetsLoading ? <Cargando /> : budgetsError ? null : <Vacio>Aún no tienes presupuestos. Crea uno para saber cuánto te queda por gastar.</Vacio>}
          </Seccion>
        )}

        {activeTab === 'goals' && (
          <Seccion titulo="Lo que quieres lograr" accion={crear('Crear meta', setGoalModalVisible)}>
            {goalsError ? <AvisoCarga motivo={goalsError} onReintentar={fetchGoals} /> : null}
            {goals.length > 0 ? (
              <Bloque>
                {goals.map((g, i) => {
                  const progreso = g.progreso || 0;
                  return (
                    <Fila
                      key={g.id}
                      primera={i === 0}
                      titulo={g.name}
                      nota={g.description || (g.presupuesto ? `Del presupuesto ${g.presupuesto.name}` : undefined)}
                      valor={progreso >= 100 ? 'Cumplida' : `${progreso}%`}
                      color={progreso >= 100 ? colors.success : undefined}
                      onPress={() => openEditGoal(g)}
                    >
                      <Medidor valor={progreso / 100} etiqueta={`Progreso de ${g.name}`} color={progreso >= 100 ? colors.success : undefined} />
                    </Fila>
                  );
                })}
              </Bloque>
            ) : goalsLoading ? <Cargando /> : goalsError ? null : <Vacio>Aún no tienes metas. Crea una y sigue cuánto te falta.</Vacio>}
          </Seccion>
        )}

        {activeTab === 'tasks' && (
          <Seccion titulo="Lo que hay que hacer" accion={crear('Crear tarea', setTaskModalVisible)}>
            {tasksError ? <AvisoCarga motivo={tasksError} onReintentar={fetchTasks} /> : null}
            {tasks.length > 0 ? (
              <Bloque>
                {tasks.map((t, i) => <TaskItem key={t.id} task={t} primera={i === 0} onToggleComplete={abrirTarea} onPress={abrirTarea} />)}
              </Bloque>
            ) : tasksLoading ? <Cargando /> : tasksError ? null : <Vacio>No hay tareas. Crea una y repártela con tu familia.</Vacio>}
          </Seccion>
        )}
      </Pagina>

      <AddBudgetModal
        visible={budgetModalVisible}
        onClose={() => setBudgetModalVisible(false)}
        onSubmit={handleCreateBudget}
      />

      <EditBudgetProgressModal
        visible={editProgressModalVisible}
        onClose={() => setEditProgressModalVisible(false)}
        onSubmit={handleUpdateBudgetProgress}
        budget={selectedBudget}
      />

      <GoalModal
        visible={goalModalVisible}
        onClose={() => setGoalModalVisible(false)}
        onSubmit={handleCreateGoal}
      />

      <AddTaskModal
        visible={taskModalVisible}
        onClose={() => setTaskModalVisible(false)}
        onSubmit={handleCreateTask}
      />

      <TaskDetailModal
        visible={taskDetailModalVisible}
        taskId={selectedTaskId}
        onClose={() => {
          setTaskDetailModalVisible(false);
          setSelectedTaskId(null);
        }}
        onDelete={() => {
          fetchTasks();
        }}
        onComplete={handleCompleteTask}
      />
      <EditGoalProgressModal
        visible={editGoalModalVisible}
        onClose={() => setEditGoalModalVisible(false)}
        onSubmit={handleUpdateGoal}
        goal={selectedGoal}
      />
    </>
  );
}
