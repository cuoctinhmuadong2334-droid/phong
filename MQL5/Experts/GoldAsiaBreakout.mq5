//+------------------------------------------------------------------+
//| GoldAsiaBreakout.mq5                                              |
//| XAUUSD: Asian range breakout + H1 EMA trend filter                |
//| Daily guard: stop at +DailyTarget or -DailyMaxLoss (acc currency) |
//| No martingale, no grid, every trade has SL/TP.                    |
//+------------------------------------------------------------------+
#property copyright "phong"
#property version   "1.00"
#property strict

#include <Trade\Trade.mqh>

//--- Money management
input group "=== Quan ly von ==="
input double InpRiskPercent     = 1.0;    // Rui ro moi lenh (% balance)
input double InpFixedLot        = 0.0;    // Lot co dinh (>0 thi bo qua % rui ro)
input double InpDailyTarget     = 200.0;  // Muc tieu ngay (tien tai khoan, vd USC)
input double InpDailyMaxLoss    = 200.0;  // Lo toi da ngay (tien tai khoan)
input int    InpMaxTradesPerDay = 2;      // So lenh toi da / ngay

//--- Sessions (server time)
input group "=== Phien giao dich (gio server) ==="
input int    InpAsiaStartHour   = 0;      // Bat dau vung phien A
input int    InpAsiaEndHour     = 7;      // Ket thuc vung phien A
input int    InpTradeStartHour  = 7;      // Bat dau cho phep vao lenh
input int    InpTradeEndHour    = 15;     // Ngung vao lenh moi
input int    InpCloseAllHour    = 20;     // Dong tat ca lenh luc

//--- Breakout
input group "=== Pha vung ==="
input double InpMinRangeUSD     = 5.0;    // Vung phien A toi thieu ($ gia)
input double InpMaxRangeUSD     = 50.0;   // Vung phien A toi da ($ gia)
input double InpBufferUSD       = 1.0;    // Khoang dem pha vung ($ gia)

//--- Trend filter
input group "=== Loc xu huong H1 ==="
input bool   InpUseTrendFilter  = true;   // Bat loc xu huong
input int    InpEmaFast         = 50;     // EMA nhanh (H1)
input int    InpEmaSlow         = 200;    // EMA cham (H1)

//--- SL / TP
input group "=== SL / TP ==="
input int    InpAtrPeriod       = 14;     // ATR period (H1)
input double InpSlAtrMult       = 1.5;    // SL = ATR(H1) x he so
input double InpMinSlUSD        = 5.0;    // SL toi thieu ($ gia)
input double InpMaxSlUSD        = 30.0;   // SL toi da ($ gia), vuot thi bo lenh
input double InpRR              = 2.0;    // Ti le R:R (TP = SL x RR)
input bool   InpUseBreakEven    = true;   // Doi SL ve hoa von
input double InpBeAtR           = 1.0;    // Doi hoa von khi lai >= x R
input double InpBeLockUSD       = 0.5;    // Khoa them ($ gia) khi hoa von

//--- Filters
input group "=== Bo loc ==="
input double InpMaxSpreadUSD    = 0.6;    // Spread toi da ($ gia)
input bool   InpUseNewsFilter   = true;   // Tranh tin USD manh (chi chay live)
input int    InpNewsMinutes     = 30;     // Truoc/sau tin (phut)

input group "=== Khac ==="
input ulong  InpMagic           = 26120401; // Magic number

//--- Globals
CTrade   trade;
int      hEmaFast = INVALID_HANDLE;
int      hEmaSlow = INVALID_HANDLE;
int      hAtr     = INVALID_HANDLE;
datetime g_lastBar = 0;
string   g_status  = "";

//+------------------------------------------------------------------+
int OnInit()
{
   if(InpAsiaEndHour <= InpAsiaStartHour || InpTradeStartHour < InpAsiaEndHour ||
      InpTradeEndHour <= InpTradeStartHour || InpCloseAllHour < InpTradeEndHour)
   {
      Print("Sai cau hinh gio: can AsiaStart < AsiaEnd <= TradeStart < TradeEnd <= CloseAll");
      return INIT_PARAMETERS_INCORRECT;
   }
   if(InpRR <= 0 || InpSlAtrMult <= 0 || InpDailyTarget <= 0 || InpDailyMaxLoss <= 0)
      return INIT_PARAMETERS_INCORRECT;

   hEmaFast = iMA(_Symbol, PERIOD_H1, InpEmaFast, 0, MODE_EMA, PRICE_CLOSE);
   hEmaSlow = iMA(_Symbol, PERIOD_H1, InpEmaSlow, 0, MODE_EMA, PRICE_CLOSE);
   hAtr     = iATR(_Symbol, PERIOD_H1, InpAtrPeriod);
   if(hEmaFast == INVALID_HANDLE || hEmaSlow == INVALID_HANDLE || hAtr == INVALID_HANDLE)
   {
      Print("Khong tao duoc indicator handle");
      return INIT_FAILED;
   }

   trade.SetExpertMagicNumber(InpMagic);
   trade.SetDeviationInPoints(50);
   trade.SetTypeFillingBySymbol(_Symbol);
   return INIT_SUCCEEDED;
}

//+------------------------------------------------------------------+
void OnDeinit(const int reason)
{
   if(hEmaFast != INVALID_HANDLE) IndicatorRelease(hEmaFast);
   if(hEmaSlow != INVALID_HANDLE) IndicatorRelease(hEmaSlow);
   if(hAtr     != INVALID_HANDLE) IndicatorRelease(hAtr);
   Comment("");
}

//+------------------------------------------------------------------+
//| Helpers                                                           |
//+------------------------------------------------------------------+
datetime DayStart(datetime t)
{
   MqlDateTime d;
   TimeToStruct(t, d);
   d.hour = 0; d.min = 0; d.sec = 0;
   return StructToTime(d);
}

int HourOf(datetime t)
{
   MqlDateTime d;
   TimeToStruct(t, d);
   return d.hour;
}

// Closed P/L today (profit + swap + commission) for this EA, and count of entries
void TodayHistory(datetime dayStart, double &closedPnl, int &entries)
{
   closedPnl = 0.0;
   entries   = 0;
   if(!HistorySelect(dayStart, TimeCurrent() + 60))
      return;
   int n = HistoryDealsTotal();
   for(int i = 0; i < n; i++)
   {
      ulong t = HistoryDealGetTicket(i);
      if(t == 0) continue;
      if((ulong)HistoryDealGetInteger(t, DEAL_MAGIC) != InpMagic) continue;
      if(HistoryDealGetString(t, DEAL_SYMBOL) != _Symbol) continue;
      closedPnl += HistoryDealGetDouble(t, DEAL_PROFIT)
                 + HistoryDealGetDouble(t, DEAL_SWAP)
                 + HistoryDealGetDouble(t, DEAL_COMMISSION);
      if(HistoryDealGetInteger(t, DEAL_ENTRY) == DEAL_ENTRY_IN)
         entries++;
   }
}

double FloatingPnl(int &count)
{
   double sum = 0.0;
   count = 0;
   for(int i = PositionsTotal() - 1; i >= 0; i--)
   {
      ulong t = PositionGetTicket(i);
      if(t == 0) continue;
      if((ulong)PositionGetInteger(POSITION_MAGIC) != InpMagic) continue;
      if(PositionGetString(POSITION_SYMBOL) != _Symbol) continue;
      sum += PositionGetDouble(POSITION_PROFIT) + PositionGetDouble(POSITION_SWAP);
      count++;
   }
   return sum;
}

void CloseAll()
{
   for(int i = PositionsTotal() - 1; i >= 0; i--)
   {
      ulong t = PositionGetTicket(i);
      if(t == 0) continue;
      if((ulong)PositionGetInteger(POSITION_MAGIC) != InpMagic) continue;
      if(PositionGetString(POSITION_SYMBOL) != _Symbol) continue;
      if(!trade.PositionClose(t))
         PrintFormat("Dong lenh %I64u that bai: %d", t, trade.ResultRetcode());
   }
}

bool GetBuffer(int handle, int shift, double &value)
{
   double buf[];
   if(CopyBuffer(handle, 0, shift, 1, buf) != 1) return false;
   value = buf[0];
   return true;
}

bool GetAsiaRange(datetime today, double &hi, double &lo)
{
   datetime from = today + InpAsiaStartHour * 3600;
   datetime to   = today + InpAsiaEndHour * 3600 - 1;
   MqlRates r[];
   int n = CopyRates(_Symbol, PERIOD_M15, from, to, r);
   if(n < 4) return false;
   hi = r[0].high;
   lo = r[0].low;
   for(int i = 1; i < n; i++)
   {
      if(r[i].high > hi) hi = r[i].high;
      if(r[i].low  < lo) lo = r[i].low;
   }
   return true;
}

// +1 up, -1 down, 0 no clear trend
int TrendDirection()
{
   if(!InpUseTrendFilter) return 2; // 2 = both directions allowed
   double f, s;
   if(!GetBuffer(hEmaFast, 1, f) || !GetBuffer(hEmaSlow, 1, s)) return 0;
   double c = iClose(_Symbol, PERIOD_H1, 1);
   if(f > s && c > s) return 1;
   if(f < s && c < s) return -1;
   return 0;
}

bool NewsBlock()
{
   if(!InpUseNewsFilter) return false;
   if(MQLInfoInteger(MQL_TESTER)) return false; // calendar not available in tester
   datetime now  = TimeTradeServer();
   datetime from = now - InpNewsMinutes * 60;
   datetime to   = now + InpNewsMinutes * 60;
   MqlCalendarValue vals[];
   if(CalendarValueHistory(vals, from, to, NULL, "USD") <= 0) return false;
   for(int i = 0; i < ArraySize(vals); i++)
   {
      MqlCalendarEvent ev;
      if(CalendarEventById(vals[i].event_id, ev) && ev.importance == CALENDAR_IMPORTANCE_HIGH)
         return true;
   }
   return false;
}

double CalcLot(double slDist, double riskMoney)
{
   double minLot  = SymbolInfoDouble(_Symbol, SYMBOL_VOLUME_MIN);
   double maxLot  = SymbolInfoDouble(_Symbol, SYMBOL_VOLUME_MAX);
   double step    = SymbolInfoDouble(_Symbol, SYMBOL_VOLUME_STEP);

   double lot;
   if(InpFixedLot > 0)
      lot = InpFixedLot;
   else
   {
      double tickVal  = SymbolInfoDouble(_Symbol, SYMBOL_TRADE_TICK_VALUE_LOSS);
      if(tickVal <= 0) tickVal = SymbolInfoDouble(_Symbol, SYMBOL_TRADE_TICK_VALUE);
      double tickSize = SymbolInfoDouble(_Symbol, SYMBOL_TRADE_TICK_SIZE);
      if(tickVal <= 0 || tickSize <= 0) return 0;
      double lossPerLot = slDist / tickSize * tickVal;
      if(lossPerLot <= 0) return 0;
      lot = riskMoney / lossPerLot;
   }

   lot = MathFloor(lot / step) * step;
   if(lot < minLot) return 0;          // risk too small for min lot -> skip trade
   if(lot > maxLot) lot = maxLot;
   return NormalizeDouble(lot, 2);
}

void ManageBreakEven()
{
   if(!InpUseBreakEven) return;
   for(int i = PositionsTotal() - 1; i >= 0; i--)
   {
      ulong t = PositionGetTicket(i);
      if(t == 0) continue;
      if((ulong)PositionGetInteger(POSITION_MAGIC) != InpMagic) continue;
      if(PositionGetString(POSITION_SYMBOL) != _Symbol) continue;

      double open = PositionGetDouble(POSITION_PRICE_OPEN);
      double sl   = PositionGetDouble(POSITION_SL);
      double tp   = PositionGetDouble(POSITION_TP);
      if(tp <= 0) continue;
      double R = MathAbs(tp - open) / InpRR;
      if(R <= 0) continue;

      long type = PositionGetInteger(POSITION_TYPE);
      if(type == POSITION_TYPE_BUY)
      {
         double bid   = SymbolInfoDouble(_Symbol, SYMBOL_BID);
         double newSl = NormalizeDouble(open + InpBeLockUSD, _Digits);
         if(bid - open >= InpBeAtR * R && (sl < newSl))
            trade.PositionModify(t, newSl, tp);
      }
      else
      {
         double ask   = SymbolInfoDouble(_Symbol, SYMBOL_ASK);
         double newSl = NormalizeDouble(open - InpBeLockUSD, _Digits);
         if(open - ask >= InpBeAtR * R && (sl == 0 || sl > newSl))
            trade.PositionModify(t, newSl, tp);
      }
   }
}

//+------------------------------------------------------------------+
void OnTick()
{
   datetime now   = TimeCurrent();
   datetime today = DayStart(now);
   int      hour  = HourOf(now);

   double closed; int entries;
   TodayHistory(today, closed, entries);
   int openCount;
   double floating = FloatingPnl(openCount);
   double pnl = closed + floating;

   // --- Daily guard
   if(pnl >= InpDailyTarget)
   {
      if(openCount > 0) CloseAll();
      g_status = "DAT MUC TIEU - nghi den ngay mai";
   }
   else if(pnl <= -InpDailyMaxLoss)
   {
      if(openCount > 0) CloseAll();
      g_status = "CHAM LO TOI DA - nghi den ngay mai";
   }
   else if(hour >= InpCloseAllHour)
   {
      if(openCount > 0) CloseAll();
      g_status = "Het gio giao dich";
   }
   else
   {
      g_status = "Dang chay";
      ManageBreakEven();
      if(openCount == 0 && entries < InpMaxTradesPerDay &&
         hour >= InpTradeStartHour && hour < InpTradeEndHour)
         TryEntry(today, pnl);
   }

   Comment(StringFormat("GoldAsiaBreakout\nP/L hom nay: %.2f / muc tieu %.2f / lo toi da -%.2f\nSo lenh: %d/%d\nTrang thai: %s",
                        pnl, InpDailyTarget, InpDailyMaxLoss, entries, InpMaxTradesPerDay, g_status));
}

//+------------------------------------------------------------------+
void TryEntry(datetime today, double pnl)
{
   // Evaluate only once per new M15 bar
   datetime barTime = iTime(_Symbol, PERIOD_M15, 0);
   if(barTime == g_lastBar) return;
   g_lastBar = barTime;

   double ask = SymbolInfoDouble(_Symbol, SYMBOL_ASK);
   double bid = SymbolInfoDouble(_Symbol, SYMBOL_BID);
   if(ask - bid > InpMaxSpreadUSD) { g_status = "Spread cao"; return; }
   if(NewsBlock())                 { g_status = "Tranh tin";  return; }

   double hi, lo;
   if(!GetAsiaRange(today, hi, lo)) return;
   double range = hi - lo;
   if(range < InpMinRangeUSD || range > InpMaxRangeUSD) { g_status = "Vung A ngoai nguong"; return; }

   MqlRates r[];
   if(CopyRates(_Symbol, PERIOD_M15, 1, 2, r) != 2) return; // r[0]=bar 2, r[1]=bar 1
   double c2 = r[0].close, c1 = r[1].close;

   int trend = TrendDirection();
   bool buySig  = (c1 > hi + InpBufferUSD) && (c2 <= hi + InpBufferUSD) && (trend == 1  || trend == 2);
   bool sellSig = (c1 < lo - InpBufferUSD) && (c2 >= lo - InpBufferUSD) && (trend == -1 || trend == 2);
   if(!buySig && !sellSig) return;

   double atr;
   if(!GetBuffer(hAtr, 1, atr)) return;
   double slDist = MathMax(atr * InpSlAtrMult, InpMinSlUSD);
   if(slDist > InpMaxSlUSD) { g_status = "SL qua rong, bo lenh"; return; }

   double stopsLevel = SymbolInfoInteger(_Symbol, SYMBOL_TRADE_STOPS_LEVEL) * _Point;
   if(slDist < stopsLevel) slDist = stopsLevel;

   // Never risk more than what is left of today's loss allowance
   double balance   = AccountInfoDouble(ACCOUNT_BALANCE);
   double riskMoney = MathMin(balance * InpRiskPercent / 100.0, InpDailyMaxLoss + pnl);
   if(riskMoney <= 0) return;

   double lot = CalcLot(slDist, riskMoney);
   if(lot <= 0) { g_status = "Lot < min, bo lenh"; return; }

   ENUM_ORDER_TYPE type = buySig ? ORDER_TYPE_BUY : ORDER_TYPE_SELL;
   double price = buySig ? ask : bid;
   double margin;
   if(OrderCalcMargin(type, _Symbol, lot, price, margin) &&
      margin > AccountInfoDouble(ACCOUNT_MARGIN_FREE) * 0.5)
   {
      g_status = "Khong du margin";
      return;
   }

   bool ok;
   if(buySig)
   {
      double sl = NormalizeDouble(ask - slDist, _Digits);
      double tp = NormalizeDouble(ask + slDist * InpRR, _Digits);
      ok = trade.Buy(lot, _Symbol, ask, sl, tp, "GAB buy");
   }
   else
   {
      double sl = NormalizeDouble(bid + slDist, _Digits);
      double tp = NormalizeDouble(bid - slDist * InpRR, _Digits);
      ok = trade.Sell(lot, _Symbol, bid, sl, tp, "GAB sell");
   }
   PrintFormat("%s lot=%.2f SL=%.2f$ range=[%.2f-%.2f] ok=%s ret=%d",
               buySig ? "BUY" : "SELL", lot, slDist, lo, hi, ok ? "true" : "false", trade.ResultRetcode());
}
//+------------------------------------------------------------------+
