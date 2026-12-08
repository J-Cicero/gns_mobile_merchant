import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonContent, IonHeader, IonToolbar, IonTitle, IonButtons, IonBackButton, IonIcon, IonModal, IonRefresher, IonRefresherContent, IonSpinner, ToastController, ViewWillEnter } from '@ionic/angular/standalone';
import { MerchantService } from '../../../core/services/merchant.service';
import { TransactionService } from '../../../core/services/transaction.service';
import { LiquidationService } from '../../../core/services/liquidation.service';
import { LiquidationRequest, LiquidationResponse } from '../../../core/models/liquidation.model';
import { TransactionResponse } from '../../../core/models/transaction.model';
import { Page } from '../../../core/models/page.model';
import { Subscription } from 'rxjs';
import { distinctUntilChanged } from 'rxjs/operators';
import { addIcons } from 'ionicons';
import {
  walletOutline, timeOutline, checkmarkCircleOutline, alertCircleOutline,
  documentTextOutline, closeOutline, close, cashOutline, checkboxOutline,
  squareOutline, chevronForwardOutline, trendingUpOutline
} from 'ionicons/icons';

@Component({
  selector: 'app-liquidation',
  templateUrl: './liquidation.component.html',
  styleUrls: ['./liquidation.component.scss'],
  standalone: true,
  imports: [CommonModule, FormsModule, IonContent, IonHeader, IonToolbar, IonTitle, IonButtons, IonBackButton, IonIcon, IonModal, IonRefresher, IonRefresherContent, IonSpinner]
})
export class LiquidationComponent implements OnInit, OnDestroy, ViewWillEnter {

  boutiqueBalance: number = 0;
  boutiqueName: string = '';

  pendingTransactions: TransactionResponse[] = [];
  selectedIds: Set<string> = new Set();

  isLoading = true;
  isSubmitting = false;
  selectedBoutiqueId: string | null = null;

  showReceipt: boolean = false;
  lastLiquidation: LiquidationResponse | null = null;
  liquidationHistory: LiquidationResponse[] = [];

  private boutiqueSub?: Subscription;

  constructor(
    private merchantService: MerchantService,
    private transactionService: TransactionService,
    private liquidationService: LiquidationService,
    private toastController: ToastController
  ) {
    addIcons({
      walletOutline, timeOutline, checkmarkCircleOutline, alertCircleOutline,
      documentTextOutline, closeOutline, close, cashOutline, checkboxOutline,
      squareOutline, chevronForwardOutline, trendingUpOutline
    });
  }

  ngOnInit() {
    this.boutiqueSub = this.merchantService.selectedBoutiqueId$
      .pipe(distinctUntilChanged())
      .subscribe(id => {
        if (id && id !== this.selectedBoutiqueId) {
          this.selectedBoutiqueId = id;
          this.loadData();
        }
      });

    this.selectedBoutiqueId = this.merchantService.getSelectedBoutiqueId();
    if (this.selectedBoutiqueId) {
      this.loadData();
    } else {
      this.isLoading = false;
    }
  }

  ngOnDestroy() {
    this.boutiqueSub?.unsubscribe();
  }

  ionViewWillEnter() {
    this.selectedBoutiqueId = this.merchantService.getSelectedBoutiqueId();
    if (this.selectedBoutiqueId) {
      this.loadData();
    }
  }

  loadData() {
    if (!this.selectedBoutiqueId) {
      this.isLoading = false;
      return;
    }

    this.isLoading = true;
    this.selectedIds.clear();

    this.merchantService.getBoutiqueById(this.selectedBoutiqueId).subscribe({
      next: (boutique) => {
        this.boutiqueBalance = Number((boutique as any).solde ?? boutique.balance) || 0;
        this.boutiqueName = boutique.name || '';
        this.loadLiquidationHistory();

        this.transactionService.getSalesHistory(this.selectedBoutiqueId!, 0, 100).subscribe({
          next: (res: Page<TransactionResponse>) => {
            this.pendingTransactions = (res.content || []).filter(
              (tx: TransactionResponse) =>
                tx.status === 'VALIDE' && !tx.retrievedByBoutique && !tx.liquidationTrackingId
            );
            this.isLoading = false;
          },
          error: () => { this.isLoading = false; }
        });
      },
      error: () => {
        this.isLoading = false;
        this.showToast('Erreur lors du chargement des données.', 'danger');
      }
    });
  }

  loadLiquidationHistory() {
    if (!this.selectedBoutiqueId) return;
    this.liquidationService.findByBoutiqueId(this.selectedBoutiqueId).subscribe({
      next: (res: any) => {
        if (res && res.content) this.liquidationHistory = res.content;
        else if (Array.isArray(res)) this.liquidationHistory = res;
        else this.liquidationHistory = [];
      },
      error: () => { this.liquidationHistory = []; }
    });
  }

  toggleSelectAll() {
    if (this.allSelected) {
      this.selectedIds.clear();
    } else {
      this.pendingTransactions.forEach(tx => this.selectedIds.add(tx.trackingId));
    }
  }

  toggleTransaction(txId: string) {
    if (this.selectedIds.has(txId)) {
      this.selectedIds.delete(txId);
    } else {
      this.selectedIds.add(txId);
    }
  }

  isSelected(txId: string): boolean {
    return this.selectedIds.has(txId);
  }

  get allSelected(): boolean {
    return this.pendingTransactions.length > 0 && this.selectedIds.size === this.pendingTransactions.length;
  }

  get selectedTransactions(): TransactionResponse[] {
    return this.pendingTransactions.filter(tx => this.selectedIds.has(tx.trackingId));
  }

  get selectedTotal(): number {
    return this.selectedTransactions.reduce((sum, tx) => sum + ((tx as any).amountCredited || tx.amount || 0), 0);
  }

  get totalPending(): number {
    return this.pendingTransactions.reduce((sum, tx) => sum + ((tx as any).amountCredited || tx.amount || 0), 0);
  }

  requestLiquidation() {
    if (this.selectedIds.size === 0 || !this.selectedBoutiqueId) return;

    this.isSubmitting = true;
    const request: LiquidationRequest = {
      boutiqueTrackingId: this.selectedBoutiqueId,
      amountToLiquidate: this.selectedTotal,
      transactionTrackingIds: Array.from(this.selectedIds)
    };

    this.merchantService.requestLiquidation(request).subscribe({
      next: (response: LiquidationResponse) => {
        this.isSubmitting = false;
        this.lastLiquidation = response;
        this.showReceipt = true;
        this.loadData();
      },
      error: (err) => {
        this.isSubmitting = false;
        this.showToast(err.error?.message || 'Erreur lors de la demande de liquidation', 'danger');
      }
    });
  }

  closeReceipt() { this.showReceipt = false; }

  async showToast(message: string, color: 'success' | 'danger' | 'warning') {
    const toast = await this.toastController.create({
      message, duration: 3000, color, position: 'top',
      buttons: [{ icon: 'close', role: 'cancel' }]
    });
    toast.present();
  }

  doRefresh(event: any) {
    this.loadData();
    setTimeout(() => event.target.complete(), 1200);
  }

  isPaidStatus(status: string): boolean {
    return status === 'PAYE' || status === 'VALIDEE';
  }

  getStatusLabel(status: string): string {
    switch (status) {
      case 'EN_ATTENTE': return 'En attente banque';
      case 'PAYE': return 'Payée';
      case 'VALIDEE': return 'Validée';
      case 'REJETEE': return 'Rejetée';
      default: return status;
    }
  }

  formatAmount(value: number): string {
    return new Intl.NumberFormat('fr-FR').format(value || 0);
  }
}
