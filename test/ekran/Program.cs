using System.Text;
using Avalonia;
using Avalonia.Controls;
using Avalonia.Controls.Primitives;
using Avalonia.Headless;
using Avalonia.Threading;
using Avalonia.VisualTree;
using Ekran;
using Ekran.Kontrast;

AppBuilder.Configure<App>()
    .UseSkia()
    .UseHeadless(new AvaloniaHeadlessPlatformOptions { UseHeadlessDrawing = false })
    .SetupWithoutStarting();

var kok = args.Length > 0 ? Path.GetFullPath(args[0]) : Kok();
var kurG = (int)(double)Sahne.Kaynak("InstallerWidth")!;
var kurY = (int)(double)Sahne.Kaynak("InstallerHeight")!;
var bilesenler = new (string klasor, Func<Control> yap, int genislik, int yukseklik)[]
{
    ("ustcubuk", () => Sahne.UstCubuk(), 1024, 640),
    ("durum", () => Sahne.Guncelleme(), 848, 640),
    ("kur", () => Sahne.Kurulum(), kurG, kurY),
    ("temalar", () => Sahne.Secici(), 848, 480),
    ("bildirim", () => Sahne.Ulasin(), 848, 640),
};
var durumlar = new (string ad, string[] sozde)[]
{
    ("dinlenik", Array.Empty<string>()),
    ("hover", new[] { ":pointerover" }),
    ("basili", new[] { ":pointerover", ":pressed" }),
    ("odak", new[] { ":focus-visible", ":focus" }),
    ("edilgen", Array.Empty<string>()),
};
var toplam = 0;
foreach (var (klasor, yap, genislik, yukseklik) in bilesenler)
{
    var cikti = Path.Combine(kok, "ui", "templates", klasor, "avalonia", "ekran");
    Directory.CreateDirectory(cikti);
    var pencere = Sahne.Pencere(yap(), genislik, yukseklik);
    pencere.Show();
    Oturt();
    var dugmeler = pencere.GetVisualDescendants().OfType<Button>()
        .Where(b => b.IsEffectivelyVisible && !b.GetVisualAncestors().OfType<ScrollBar>().Any()).ToList();
    foreach (var (ad, sozde) in durumlar)
    {
        var etkin = dugmeler.Select(b => b.IsEnabled).ToList();
        foreach (var b in dugmeler)
        {
            foreach (var s in sozde) ((IPseudoClasses)b.Classes).Add(s);
            if (ad == "edilgen") b.IsEnabled = false;
        }
        Oturt();
        pencere.CaptureRenderedFrame()?.Save(Path.Combine(cikti, ad + ".png"));
        for (var i = 0; i < dugmeler.Count; i++)
        {
            foreach (var s in sozde) ((IPseudoClasses)dugmeler[i].Classes).Remove(s);
            dugmeler[i].IsEnabled = etkin[i];
        }
        Oturt();
    }
    var satirlar = new List<string>();
    var denetim = 0;
    foreach (var b in dugmeler)
        foreach (var s in new[] { "", ":pointerover", ":pressed", ":focus-visible" })
        {
            denetim++;
            satirlar.AddRange(KabukTests.Tasmalar(b, s));
        }
    foreach (var b in dugmeler) b.IsEnabled = false;
    Oturt();
    foreach (var b in dugmeler)
    {
        denetim++;
        satirlar.AddRange(KabukTests.Tasmalar(b, "").Select(x => "edilgen " + x));
    }
    pencere.Close();
    var sb = new StringBuilder();
    sb.AppendLine($"bilesen: {klasor}  pencere: {genislik}x{yukseklik}  dugme: {dugmeler.Count}  denetim: {denetim}  tasma: {satirlar.Count}");
    sb.AppendLine("dugmeler: " + string.Join(", ", dugmeler.Select(b => string.IsNullOrEmpty(b.Name) ? b.Content?.ToString() : b.Name)));
    foreach (var s in satirlar.Distinct()) sb.AppendLine(s);
    File.WriteAllText(Path.Combine(cikti, "kirpma.txt"), sb.ToString(), new UTF8Encoding(false));
    Console.Write(sb.ToString());
    toplam += satirlar.Count;
}
{
    var cikti = Path.Combine(kok, "ui", "templates", "temalar", "avalonia", "ekran");
    var pencere = Sahne.Pencere(Sahne.TemaSahnesi(), 1024, 640);
    pencere.Show();
    Oturt();
    var firca = (Avalonia.Media.SolidColorBrush)Sahne.Kaynak("Renk1")!;
    var ilk = firca.Color;
    var acik = Ekran.Kabuk.Temalar.Liste.First(t => Ekran.Kabuk.TemaHesap.AcikMi(t));
    var koyu = Ekran.Kabuk.Temalar.Liste.Skip(1).First(t => !Ekran.Kabuk.TemaHesap.AcikMi(t));
    Ekran.Kabuk.Temalar.Uygula(acik.Id, false);
    Oturt();
    pencere.CaptureRenderedFrame()?.Save(Path.Combine(cikti, "tema-acik.png"));
    var acikRenk = firca.Color;
    Ekran.Kabuk.Temalar.Uygula(koyu.Id, false);
    Oturt();
    pencere.CaptureRenderedFrame()?.Save(Path.Combine(cikti, "tema-koyu.png"));
    Ekran.Kabuk.Temalar.Uygula(Ekran.Kabuk.Temalar.Liste[0].Id, false);
    Oturt();
    pencere.CaptureRenderedFrame()?.Save(Path.Combine(cikti, "tema-standart.png"));
    var dondu = firca.Color == ilk;
    pencere.Close();
    Console.WriteLine($"tema: {Ekran.Kabuk.Temalar.Liste.Count} tema, acik={acik.Id} degisti={acikRenk != ilk} koyu={koyu.Id} standarta dondu={dondu}");
    if (acikRenk == ilk || !dondu) toplam++;
}
{
    var cikti = Path.Combine(kok, "ui", "templates", "bildirim", "avalonia", "ekran");
    var form = Sahne.Ulasin();
    var pencere = Sahne.Pencere(form, 848, 640);
    pencere.Show();
    Oturt();
    var kutular = form.GetVisualDescendants().OfType<TextBox>().ToList();
    var durum = form.GetVisualDescendants().OfType<TextBlock>().First(t => t.Name == "DurumYazisi");
    var gonder = form.GetVisualDescendants().OfType<Button>().First(b => b.Name == "GonderDugmesi");
    var ekle = form.GetVisualDescendants().OfType<Button>().First(b => b.Name == "GoruntuEkleDugmesi");
    var bosEdilgen = !gonder.IsEnabled;
    var yukseklik = durum.Bounds.Height;

    using var buyuk = new SkiaSharp.SKBitmap(3200, 2000);
    var rastgele = new Random(7);
    var noktalar = new byte[buyuk.ByteCount];
    rastgele.NextBytes(noktalar);
    System.Runtime.InteropServices.Marshal.Copy(noktalar, 0, buyuk.GetPixels(), noktalar.Length);
    using var png = buyuk.Encode(SkiaSharp.SKEncodedImageFormat.Png, 100);
    var kucuk = Ekran.Kabuk.Goruntu.Kucult(png.ToArray());
    using var cozulen = kucuk is null ? null : SkiaSharp.SKBitmap.Decode(kucuk);
    var goruntuTamam = kucuk is not null && kucuk.Length <= 150 * 1024 && Math.Max(cozulen!.Width, cozulen.Height) <= 1600;
    var bozukTamam = Ekran.Kabuk.Goruntu.Kucult(new byte[] { 1, 2, 3 }) is null;

    form.GoruntuSecici = () => Task.FromResult<(string, byte[])?>(("ekran.png", png.ToArray()));
    ekle.RaiseEvent(new Avalonia.Interactivity.RoutedEventArgs(Button.ClickEvent));
    var bekle = DateTime.UtcNow.AddSeconds(20);
    while (DateTime.UtcNow < bekle && form.GetVisualDescendants().OfType<Button>().All(b => b.Name != "GoruntuKaldirDugmesi" || !b.IsVisible)) Oturt();

    Ekran.Kabuk.BildirimGirdisi? giden = null;
    kutular[0].Text = "Kaydet düğmesi ikinci tıklamada yanıt vermiyor.";
    kutular[1].Text = "ornek@teknesyum.dev";
    form.Gonderici = g => { giden = g; return Task.FromResult(new Ekran.Kabuk.BildirimSonucu(false, 0, false, Ekran.Kabuk.BildirimHatasi.Ag)); };
    Oturt();
    var doluEtkin = gonder.IsEnabled;
    form.Gonder().GetAwaiter().GetResult();
    Oturt();
    var hataMetni = durum.Text;
    var hataDugme = gonder.Content?.ToString();
    var notDuruyor = kutular[0].Text!.Length > 0;
    var hataYukseklik = durum.Bounds.Height;
    pencere.CaptureRenderedFrame()?.Save(Path.Combine(cikti, "hata.png"));
    form.Gonderici = g => { giden = g; return Task.FromResult(new Ekran.Kabuk.BildirimSonucu(true, 42, false, Ekran.Kabuk.BildirimHatasi.Yok)); };
    form.Gonder().GetAwaiter().GetResult();
    Oturt();
    pencere.CaptureRenderedFrame()?.Save(Path.Combine(cikti, "ulasti.png"));
    var tamam = bosEdilgen && doluEtkin && goruntuTamam && bozukTamam && giden?.Goruntu is not null && hataDugme == "Yeniden dene" && notDuruyor
        && durum.Text == "Bildirimin ulaştı, teşekkürler." && string.IsNullOrEmpty(kutular[0].Text) && gonder.Content?.ToString() == "Gönder"
        && yukseklik > 0 && Math.Abs(hataYukseklik - yukseklik) < 0.5 && Math.Abs(durum.Bounds.Height - yukseklik) < 0.5;
    pencere.Close();
    Console.WriteLine($"bildirim: bos edilgen={bosEdilgen} dolu etkin={doluEtkin} goruntu={kucuk?.Length} bayt/{cozulen?.Width}x{cozulen?.Height} bozuk reddedildi={bozukTamam} giden goruntu={giden?.Goruntu is not null} hata=\"{hataMetni}\" dugme={hataDugme} not duruyor={notDuruyor} son=\"{durum.Text}\" durum yuksekligi={yukseklik}/{hataYukseklik}/{durum.Bounds.Height} tamam={tamam}");
    if (!tamam) toplam++;
}
{
    var cikti = Path.Combine(kok, "ui", "templates", "rehber", "avalonia", "ekran");
    Directory.CreateDirectory(cikti);
    var depo = new Dictionary<string, object?>();
    var ayar = new Ekran.Kabuk.RehberAyar(k => depo.GetValueOrDefault(k), (k, v) => depo[k] = v);
    var hedef = new Button { Content = "Kaydet", Name = "KaydetDugmesi", Width = 160, HorizontalAlignment = Avalonia.Layout.HorizontalAlignment.Left, VerticalAlignment = Avalonia.Layout.VerticalAlignment.Top, Margin = new Thickness(40, 120, 0, 0) };
    var yigin = new Panel();
    var yardim = new List<Ekran.Kabuk.YardimKaydi> { new("ana", c => c is Button { Name: "KaydetDugmesi" }, "Kaydet", "Değişiklikleri kaydeder.") };
    var sahne = new Panel();
    sahne.Children.Add(yigin);
    var pencere = Sahne.Pencere(sahne, 800, 480);
    var rehber = new Ekran.Kabuk.Rehber(pencere, yardim, () => "ana", _ => "Kaydet düğmesine bas", ayar);
    rehber.Bant.VerticalAlignment = Avalonia.Layout.VerticalAlignment.Top;
    rehber.Bant.Margin = new Thickness(40, 40, 40, 0);
    yigin.Children.Add(hedef);
    yigin.Children.Add(rehber.Bant);
    pencere.Show();
    Oturt();
    var bantVardi = rehber.Bant.IsVisible;
    pencere.CaptureRenderedFrame()?.Save(Path.Combine(cikti, "bant.png"));
    pencere.MouseMove(new Avalonia.Point(100, 140));
    Oturt();
    pencere.KeyPress(Avalonia.Input.Key.RightCtrl, Avalonia.Input.RawInputModifiers.Control);
    Oturt();
    var balonKutu = new Ekran.Kabuk.RehberBalonu { HorizontalAlignment = Avalonia.Layout.HorizontalAlignment.Left, VerticalAlignment = Avalonia.Layout.VerticalAlignment.Top, Margin = new Thickness(40) };
    balonKutu.Doldur("Kaydet", "Değişiklikleri kaydeder.", "Kaydet düğmesine bas", "Şimdi:");
    var balonPencere = Sahne.Pencere(balonKutu, 480, 220);
    balonPencere.Show();
    Oturt();
    balonPencere.CaptureRenderedFrame()?.Save(Path.Combine(cikti, "balon.png"));
    balonPencere.Close();
    var bayrak = depo.GetValueOrDefault("yardimGoruldu") is true;
    pencere.KeyRelease(Avalonia.Input.Key.RightCtrl, Avalonia.Input.RawInputModifiers.None);
    Oturt();
    var bantGitti = !rehber.Bant.IsVisible;
    var ilkDepo = new Dictionary<string, object?>();
    var ilkAyar = new Ekran.Kabuk.RehberAyar(k => ilkDepo.GetValueOrDefault(k), (k, v) => ilkDepo[k] = v);
    var gidildi = 0;
    var yakalandi = Ekran.Kabuk.Rehber.IlkBasis(ilkAyar, () => true, () => gidildi++, () => gidildi++);
    var ikinci = Ekran.Kabuk.Rehber.IlkBasis(ilkAyar, () => true, () => gidildi++, () => gidildi++);
    var kapaliDepo = new Dictionary<string, object?> { ["rehberAcik"] = false };
    var kapaliBant = new Ekran.Kabuk.RehberBandi(new Ekran.Kabuk.RehberAyar(k => kapaliDepo.GetValueOrDefault(k), (k, v) => kapaliDepo[k] = v), "x");
    pencere.Close();
    var rehberTamam = bantVardi && bayrak && bantGitti && yakalandi && !ikinci && gidildi == 2 && !kapaliBant.IsVisible;
    Console.WriteLine($"rehber: bant vardi={bantVardi} bayrak={bayrak} bant gitti={bantGitti} ilk basis yakalandi={yakalandi} ikinci={ikinci} kapali ayarda bant={kapaliBant.IsVisible} tamam={rehberTamam}");
    if (!rehberTamam) toplam++;
}
{
    var cikti = Path.Combine(kok, "ui", "templates", "desenler", "avalonia", "ekran");
    Directory.CreateDirectory(cikti);
    var calisti = 0;
    var iki = new Ekran.Kabuk.IkiBasisDugme { Content = "Sil", Width = 200, Calistir = () => calisti++ };
    var yuvaKayit = new List<string>();
    var yuva = new Ekran.Kabuk.UzunBasisYuvasi { Width = 220, Height = 48, Sure = TimeSpan.FromMilliseconds(200), Yukle = () => yuvaKayit.Add("yukle"), Kaydet = () => yuvaKayit.Add("kaydet"), Sil = () => yuvaKayit.Add("sil"), Icerik = new TextBlock { Text = "Slot 1", HorizontalAlignment = Avalonia.Layout.HorizontalAlignment.Center, VerticalAlignment = Avalonia.Layout.VerticalAlignment.Center } };
    var kaynak = new Border { Width = 120, Height = 40, Background = Avalonia.Media.Brushes.Transparent, Child = new TextBlock { Text = "Kaynak" } };
    var h1 = new Border { Width = 120, Height = 40, Child = new TextBlock { Text = "Temiz" } };
    var h2 = new Border { Width = 120, Height = 40, Child = new TextBlock { Text = "Kural" } };
    var tablo = new Ekran.Kabuk.SabitTablo(new[] { "Ad", "Durum" }) { Height = 120, Width = 300 };
    for (var i = 0; i < 20; i++) tablo.Satir("Satır " + i, "Tamam");
    var rozet = new Ekran.Kabuk.SorunRozeti();
    var yigin = new StackPanel { Spacing = 12, Margin = new Thickness(24), HorizontalAlignment = Avalonia.Layout.HorizontalAlignment.Left };
    foreach (var c in new Control[] { iki, yuva, kaynak, h1, h2, tablo, rozet }) yigin.Children.Add(c);
    var bildirimler = new List<string>();
    var birakilan = new List<Ekran.Kabuk.Uygunluk>();
    Ekran.Kabuk.SurukleUygunluk.Baglan(kaynak, () => new[] { h1, h2 }, (_, h) => h == h1 ? (Ekran.Kabuk.Uygunluk.Temiz, "") : (Ekran.Kabuk.Uygunluk.Kural, "Kural ihlali"), (_, _, d) => birakilan.Add(d), (m, _) => bildirimler.Add(m));
    var pencere = Sahne.Pencere(yigin, 640, 640);
    pencere.Show();
    Oturt();
    var bas = iki.Content?.ToString();
    var ikiNokta = iki.TranslatePoint(new Avalonia.Point(10, 10), pencere) ?? default;
    pencere.MouseDown(ikiNokta, Avalonia.Input.MouseButton.Left);
    pencere.MouseUp(ikiNokta, Avalonia.Input.MouseButton.Left);
    Oturt();
    var onayMetni = iki.Content?.ToString();
    pencere.CaptureRenderedFrame()?.Save(Path.Combine(cikti, "onay.png"));
    pencere.MouseDown(ikiNokta, Avalonia.Input.MouseButton.Left);
    pencere.MouseUp(ikiNokta, Avalonia.Input.MouseButton.Left);
    Oturt();
    var ikiTamam = calisti == 1 && onayMetni != bas && iki.Content?.ToString() == bas;
    var yuvaNokta = yuva.TranslatePoint(new Avalonia.Point(20, 20), pencere) ?? default;
    pencere.MouseDown(yuvaNokta, Avalonia.Input.MouseButton.Left);
    Thread.Sleep(300);
    typeof(Ekran.Kabuk.UzunBasisYuvasi).GetMethod("Adim", System.Reflection.BindingFlags.NonPublic | System.Reflection.BindingFlags.Instance)!.Invoke(yuva, null);
    pencere.MouseUp(yuvaNokta, Avalonia.Input.MouseButton.Left);
    Oturt();
    pencere.MouseDown(yuvaNokta, Avalonia.Input.MouseButton.Left);
    pencere.MouseUp(yuvaNokta, Avalonia.Input.MouseButton.Left);
    Oturt();
    var yuvaTamam = yuvaKayit.SequenceEqual(new[] { "kaydet", "yukle" });
    var kn = kaynak.TranslatePoint(new Avalonia.Point(10, 10), pencere) ?? default;
    var n1 = h1.TranslatePoint(new Avalonia.Point(10, 10), pencere) ?? default;
    pencere.MouseDown(kn, Avalonia.Input.MouseButton.Left);
    pencere.MouseMove(new Avalonia.Point(kn.X + 20, kn.Y + 2));
    Oturt();
    var boyandi = h1.BorderBrush is not null && h2.BorderBrush is not null && !ReferenceEquals(h1.BorderBrush, h2.BorderBrush);
    pencere.CaptureRenderedFrame()?.Save(Path.Combine(cikti, "suruklenen.png"));
    pencere.MouseMove(n1);
    pencere.MouseUp(n1, Avalonia.Input.MouseButton.Left);
    Oturt();
    var surukleTamam = boyandi && birakilan.SequenceEqual(new[] { Ekran.Kabuk.Uygunluk.Temiz }) && h1.BorderBrush is null && h2.BorderBrush is null;
    var rozetGizli = !rozet.IsVisible;
    rozet.Say(3);
    Oturt();
    var rozetTamam = rozetGizli && rozet.IsVisible && rozet.Adet == 3;
    pencere.CaptureRenderedFrame()?.Save(Path.Combine(cikti, "desenler.png"));
    var baslikY = tablo.Children.OfType<Border>().First().Bounds.Y;
    var tabloTamam = baslikY == 0 && tablo.Bounds.Height <= 120.5;
    pencere.Close();
    var desenTamam = ikiTamam && yuvaTamam && surukleTamam && rozetTamam && tabloTamam;
    Console.WriteLine($"desenler: iki basis={ikiTamam} uzun basis={yuvaTamam} ({string.Join(",", yuvaKayit)}) surukle={surukleTamam} rozet={rozetTamam} tablo={tabloTamam} tamam={desenTamam}");
    if (!desenTamam) toplam++;
}
{
    var hareket = Ekran.Kabuk.YayAyarlari.Hareket;
    var kontrol = Ekran.Kabuk.YayAyarlari.Kontrol;
    var (yx, yv) = Ekran.Kabuk.Yay.Adim(0.4, 3, 1, 120, hareket);
    var jetonTamam = hareket.TepkiMs == 280 && hareket.Sonum == 0.85 && kontrol.TepkiMs == 180 && kontrol.Sonum == 1;
    Console.WriteLine($"yay: hareket={hareket.TepkiMs}ms/{hareket.Sonum} kontrol={kontrol.TepkiMs}ms/{kontrol.Sonum} adim={yx:R}/{yv:R} jeton tamam={jetonTamam}");
    if (!jetonTamam) toplam++;
}
Console.WriteLine("toplam tasma: " + toplam);
return toplam == 0 ? 0 : 1;

static void Oturt()
{
    var son = DateTime.UtcNow.AddMilliseconds(1500);
    while (DateTime.UtcNow < son)
    {
        Dispatcher.UIThread.RunJobs();
        AvaloniaHeadlessPlatform.ForceRenderTimerTick(1);
        Thread.Sleep(4);
    }
    KabukTests.Bekle();
}

static string Kok()
{
    var d = new DirectoryInfo(AppContext.BaseDirectory);
    while (d != null && !Directory.Exists(Path.Combine(d.FullName, "ui", "templates"))) d = d.Parent;
    return d?.FullName ?? throw new InvalidOperationException("ui/templates bulunamadı");
}
