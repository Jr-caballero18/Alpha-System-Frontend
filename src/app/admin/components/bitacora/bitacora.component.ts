import { Component, OnInit } from '@angular/core';
import { ApiService } from '../../../services/laravel.service';

@Component({
  selector: 'app-bitacora',
  standalone: false,
  templateUrl: './bitacora.component.html',
  styleUrl: './bitacora.component.scss'
})
export class BitacoraComponent implements OnInit {
  registros: any[] = [];
  cargando = true;

  constructor(private api: ApiService) {}

  ngOnInit(): void {
    this.api.getBitacora().subscribe({
      next: (res: any) => {
        this.registros = (res.data || []).map((r: any) => ({
          ...r,
          quien: r.usuario ? `${r.usuario.nombreUsr} ${r.usuario.apellidoP}` : 'Sistema / registro público'
        }));
        this.cargando = false;
      },
      error: () => (this.cargando = false)
    });
  }

  detalle(r: any): string[] {
    const antes = r.valores_anteriores || {};
    const despues = r.valores_nuevos || {};
    const campos = Object.keys({ ...antes, ...despues })
      .filter(c => !['created_at', 'updated_at'].includes(c));
    return campos.map(c => {
      if (r.accion === 'CREAR') return `${c}: ${despues[c]}`;
      if (r.accion === 'ELIMINAR' && !r.valores_nuevos) return `${c}: ${antes[c]}`;
      return `${c}: ${antes[c] ?? '—'} → ${despues[c] ?? '—'}`;
    });
  }

  color(accion: string): any {
    return ({ CREAR: 'success', EDITAR: 'info', ELIMINAR: 'danger', RESTAURAR: 'secondary',
              DEVOLVER: 'secondary', COBRAR_MULTA: 'warn' } as any)[accion] || 'contrast';
  }
}