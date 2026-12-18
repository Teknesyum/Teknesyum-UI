// teknesyum-ui template hareket/avalonia/Yay.cs
#nullable enable
using System;
using System.Diagnostics;
using Avalonia;
using Avalonia.Controls;
using Avalonia.Threading;

namespace {{AD}}.Kabuk
{
    public readonly record struct YayAyar(double TepkiMs, double Sonum, double Esik = 0.001);

    public static class YayAyarlari
    {
        public static YayAyar Kontrol => new(Sure("SpringControl", 180), 1);
        public static YayAyar Hareket => new(Sure("SpringMove", 280), Sayi("SpringMoveDamping", 0.85));

        static object? Kaynak(string ad) => Application.Current?.TryFindResource(ad, out var d) == true ? d : null;

        static double Sure(string ad, double yedek) => Kaynak(ad) is TimeSpan t ? t.TotalMilliseconds : yedek;

        static double Sayi(string ad, double yedek) => Kaynak(ad) is double d ? d : yedek;
    }

    public sealed class Yay
    {
        public static Func<bool> AzHareket { get; set; } = () => false;

        readonly YayAyar _ayar;
        readonly Action<double, double> _guncelle;
        readonly Action? _bitti;
        readonly Stopwatch _saat = new();
        readonly DispatcherTimer _zamanlayici;
        double _x;
        double _v;
        double _hedef;
        double _onceki;
        bool _calisiyor;

        public Yay(YayAyar ayar, Action<double, double> guncelle, double baslangic = 0, Action? bitti = null)
        {
            _ayar = ayar;
            _guncelle = guncelle;
            _bitti = bitti;
            _x = _hedef = baslangic;
            _zamanlayici = new DispatcherTimer(TimeSpan.FromMilliseconds(8), DispatcherPriority.Render, Tik);
            _zamanlayici.Stop();
        }

        public double Deger => _x;
        public double Hiz => _v;
        public double Hedef => _hedef;
        public bool Caliyor => _calisiyor;

        public void Git(double hedef)
        {
            _hedef = hedef;
            if (AzHareket())
            {
                Dur();
                _x = hedef;
                _v = 0;
                _guncelle(_x, 0);
                _bitti?.Invoke();
                return;
            }
            if (_calisiyor) return;
            _calisiyor = true;
            _saat.Restart();
            _onceki = 0;
            _zamanlayici.Start();
        }

        public void Ayarla(double x)
        {
            Dur();
            _hedef = _x = x;
            _v = 0;
            _guncelle(x, 0);
        }

        public void Dur()
        {
            if (!_calisiyor) return;
            _zamanlayici.Stop();
            _calisiyor = false;
        }

        void Tik(object? gonderen, EventArgs e)
        {
            var simdi = _saat.Elapsed.TotalMilliseconds;
            var ms = Math.Min(simdi - _onceki, 64);
            _onceki = simdi;
            (_x, _v) = Adim(_x, _v, _hedef, ms, _ayar);
            if (Durdu(_x, _v, _hedef, _ayar))
            {
                Dur();
                _x = _hedef;
                _v = 0;
                _guncelle(_x, 0);
                _bitti?.Invoke();
                return;
            }
            _guncelle(_x, _v);
        }

        public static bool Durdu(double x, double v, double hedef, YayAyar a)
        {
            var w = 2 * Math.PI / (Math.Max(a.TepkiMs, 1) / 1000);
            return Math.Abs(x - hedef) <= a.Esik && Math.Abs(v) <= a.Esik * w;
        }

        public static (double X, double V) Adim(double konum, double hiz, double hedef, double ms, YayAyar a)
        {
            if (a.TepkiMs <= 0) return (hedef, 0);
            var t = ms / 1000;
            var w = 2 * Math.PI / (a.TepkiMs / 1000);
            var z = a.Sonum;
            var x0 = konum - hedef;
            var v0 = hiz;
            double x, v;
            if (z < 1)
            {
                var wd = w * Math.Sqrt(1 - z * z);
                var e = Math.Exp(-z * w * t);
                var c = Math.Cos(wd * t);
                var s = Math.Sin(wd * t);
                var b = (v0 + z * w * x0) / wd;
                x = e * (x0 * c + b * s);
                v = e * (v0 * c - (x0 * wd + z * w * (v0 + z * w * x0) / wd) * s);
            }
            else if (z == 1)
            {
                var e = Math.Exp(-w * t);
                var b = v0 + w * x0;
                x = e * (x0 + b * t);
                v = e * (v0 - w * b * t);
            }
            else
            {
                var q = Math.Sqrt(z * z - 1);
                var r1 = -w * (z - q);
                var r2 = -w * (z + q);
                var c2 = (v0 - r1 * x0) / (r2 - r1);
                var c1 = x0 - c2;
                x = c1 * Math.Exp(r1 * t) + c2 * Math.Exp(r2 * t);
                v = c1 * r1 * Math.Exp(r1 * t) + c2 * r2 * Math.Exp(r2 * t);
            }
            return (hedef + x, v);
        }
    }
}
