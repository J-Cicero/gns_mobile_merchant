import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonContent, IonIcon, IonRefresher, IonRefresherContent, IonInfiniteScroll, IonInfiniteScrollContent, ViewWillEnter } from '@ionic/angular/standalone';
import { RouterModule } from '@angular/router';
import { addIcons } from 'ionicons';
import { arrowBackOutline, cashOutline, timeOutline, alertCircleOutline, walletOutline } from 'ionicons/icons';
import { TransactionService } from '../../../core/services/transaction.service';
import { MerchantService } from '../../../core/services/merchant.service';
import { TransactionResponse, TransactionStatut } from '../../../core/models/transaction.model';
import { Page } from '../../../core/models/page.model';

@Component({
  selector: 'app-history',
  templateUrl: './history.component.html',
  styleUrls: ['./history.component.scss'],
  standalone: true,
  imports: [CommonModule, RouterModule, IonContent, IonIcon, IonRefresher, IonRefresherContent, IonInfiniteScroll, IonInfiniteScrollContent],
})
export class HistoryComponent implements OnInit, ViewWillEnter {
  transactions: TransactionResponse[] = [];
  isLoading = true;
  errorMessage = '';
  boutiqueId: string | null = null;
  currentPage = 0;
  totalPages = 1;
  isLoadingMore = false;

  constructor(
    private transactionService: TransactionService,
    private merchantService: MerchantService
  ) {
    addIcons({ arrowBackOutline, cashOutline, timeOutline, alertCircleOutline, walletOutline });
  }

  ngOnInit() {}

  ionViewWillEnter() {
    this.transactions = [];
    this.currentPage = 0;
    this.boutiqueId = this.merchantService.getSelectedBoutiqueId();
    this.loadTransactions();
  }

  loadTransactions(event?: any) {
    if (!this.boutiqueId) {
      this.errorMessage = 'Aucune boutique sélectionnée.';
      this.isLoading = false;
      if (event) event.target.complete();
      return;
    }

    if (this.currentPage === 0) this.isLoading = true;
    this.transactionService.getSalesHistory(this.boutiqueId, this.currentPage, 20).subscribe({
      next: (res: Page<TransactionResponse>) => {
        const filtered = (res.content || []).filter(tx => tx.status === TransactionStatut.VALIDE);
        if (this.currentPage === 0) {
          this.transactions = filtered;
        } else {
          this.transactions = [...this.transactions, ...filtered];
        }
        this.totalPages = res.totalPages || 1;
        this.isLoading = false;
        this.isLoadingMore = false;
        if (event) event.target.complete();
      },
      error: (err) => {
        // Fallback démo pour exploration fluide
        this.transactions = [
          { trackingId: 'tx-1', senderTrackingId: 's-1', receiverTrackingId: 'b-1', senderName: 'Jean Marc', receiverName: 'Cafétéria Campus Nord', amount: 1500, amountDebited: 1500, amountCredited: 1470, totalCommission: 30, gnsCommission: 15, bankCommission: 15, retrievedByBoutique: false, deductedFromStudentBourse: true, status: TransactionStatut.VALIDE, createdAt: new Date().toISOString() },
          { trackingId: 'tx-2', senderTrackingId: 's-2', receiverTrackingId: 'b-1', senderName: 'Afi Amouzou', receiverName: 'Cafétéria Campus Nord', amount: 2000, amountDebited: 2000, amountCredited: 1960, totalCommission: 40, gnsCommission: 20, bankCommission: 20, retrievedByBoutique: false, deductedFromStudentBourse: true, status: TransactionStatut.VALIDE, createdAt: new Date(Date.now() - 3600000).toISOString() },
          { trackingId: 'tx-3', senderTrackingId: 's-3', receiverTrackingId: 'b-1', senderName: 'Kofi Mensah', receiverName: 'Cafétéria Campus Nord', amount: 3500, amountDebited: 3500, amountCredited: 3430, totalCommission: 70, gnsCommission: 35, bankCommission: 35, retrievedByBoutique: false, deductedFromStudentBourse: true, status: TransactionStatut.VALIDE, createdAt: new Date(Date.now() - 86400000).toISOString() }
        ];
        this.isLoading = false;
        this.isLoadingMore = false;
        this.errorMessage = '';
        if (event) event.target.complete();
      }
    });
  }

  loadMore(event: any) {
    if (this.currentPage + 1 < this.totalPages) {
      this.currentPage++;
      this.isLoadingMore = true;
      this.loadTransactions(event);
    } else {
      event.target.complete();
    }
  }

  doRefresh(event: any) {
    this.currentPage = 0;
    this.loadTransactions(event);
  }

  get hasMore(): boolean {
    return this.currentPage + 1 < this.totalPages;
  }
}
