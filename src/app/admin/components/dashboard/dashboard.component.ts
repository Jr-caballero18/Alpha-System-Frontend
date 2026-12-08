import { Component, OnInit } from '@angular/core';
import { ApiService } from '../../../services/laravel.service';

@Component({
  selector: 'app-dashboard',
  standalone: false,
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss'
})
export class DashboardComponent implements OnInit {
  cargando = true;
  totales: any = {};
  datos: any = null;

  chartMeses: any;
  chartLibros: any;
  chartMultas: any;
  opciones = { responsive: true, plugins: { legend: { display: false } } };

  constructor(private api: ApiService) {}

  ngOnInit(): void {
    this.api.getDashboard().subscribe({
      next: (res: any) => {
        this.datos = res.data;
        this.totales = res.data.totales;
        this.armarGraficas();
        this.cargando = false;
      },
      error: () => (this.cargando = false)
    });
  }

  // ---------- Gráficas ----------
  private armarGraficas(): void {
    const meses = this.filasMeses();
    const libros = this.filasLibros();
    const multas = this.filasMultas();

    this.chartMeses = {
      labels: meses.map(f => f.Mes),
      datasets: [{ label: 'Préstamos', data: meses.map(f => f.Préstamos), backgroundColor: '#e8654f' }]
    };
    this.chartLibros = {
      labels: libros.map(f => f.Título),
      datasets: [{ label: 'Veces prestado', data: libros.map(f => f['Veces prestado']), backgroundColor: '#725b3a' }]
    };
    this.chartMultas = {
      labels: multas.map(f => f.Usuario),
      datasets: [{ label: 'Monto ($)', data: multas.map(f => f['Monto ($)']), backgroundColor: '#d9534f' }]
    };
  }

  // ---------- Filas (se reutilizan en gráficas, Excel y PDF) ----------
  filasMeses(): any[] {
    return (this.datos?.prestamosPorMes || []).map((m: any) => ({ Mes: m.mes, Préstamos: Number(m.total) }));
  }

  filasLibros(): any[] {
    return (this.datos?.librosMasPrestados || []).map((l: any) => ({
      Título: l.libro?.titulo ?? l.idLibro,
      Autor: l.libro?.autor ?? '',
      'Veces prestado': Number(l.total)
    }));
  }

  filasMultas(): any[] {
    return (this.datos?.usuariosConMasMultas || []).map((u: any) => ({
      Usuario: `${u.usuario?.nombreUsr ?? ''} ${u.usuario?.apellidoP ?? ''}`.trim(),
      Correo: u.usuario?.correoUsr ?? '',
      Multas: Number(u.multas),
      'Monto ($)': Number(u.monto)
    }));
  }

  // ---------- Exportar ----------
  async exportarExcel(): Promise<void> {
    const XLSX = await import('xlsx');
    const libro = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(libro, XLSX.utils.json_to_sheet([this.totales]), 'Totales');
    XLSX.utils.book_append_sheet(libro, XLSX.utils.json_to_sheet(this.filasMeses()), 'Préstamos por mes');
    XLSX.utils.book_append_sheet(libro, XLSX.utils.json_to_sheet(this.filasLibros()), 'Libros más prestados');
    XLSX.utils.book_append_sheet(libro, XLSX.utils.json_to_sheet(this.filasMultas()), 'Usuarios con multas');
    XLSX.writeFile(libro, `dashboard-alpha-${this.hoy()}.xlsx`);
  }

  async exportarPDF(): Promise<void> {
    const { jsPDF } = await import('jspdf');
    const autoTable = (await import('jspdf-autotable')).default;
    const doc = new jsPDF();

    doc.setFontSize(16);
    doc.text('Alpha System - Estadísticas', 14, 15);
    doc.setFontSize(10);
    doc.text(`Generado: ${this.hoy()}`, 14, 21);

    const tabla = (titulo: string, filas: any[]) => {
      const y = ((doc as any).lastAutoTable?.finalY ?? 25) + 10;
      doc.setFontSize(12);
      doc.text(titulo, 14, y);
      const columnas = filas.length ? Object.keys(filas[0]) : ['Sin datos'];
      autoTable(doc, {
        startY: y + 3,
        head: [columnas],
        body: filas.map(f => columnas.map(c => f[c])),
        headStyles: { fillColor: [232, 101, 79] }
      });
    };

    tabla('Totales', [this.totales]);
    tabla('Préstamos por mes', this.filasMeses());
    tabla('Libros más prestados', this.filasLibros());
    tabla('Usuarios con más multas', this.filasMultas());

    doc.save(`dashboard-alpha-${this.hoy()}.pdf`);
  }

  private hoy(): string {
    return new Date().toISOString().slice(0, 10);
  }
}