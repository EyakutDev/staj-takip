import { imzaYolu } from "./imza";

/**
 * Giriş ve şifre ekranlarının hareketleri. Parçalar `data-p` ile bulunur; React bu öğelerin
 * stilini yönetmez, böylece iki taraf birbirinin değerini ezmez. Cihazda "hareketi azalt"
 * açıksa her adım anında biter.
 */
const az = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
export const bekle = (ms: number) => new Promise<void>((r) => setTimeout(r, az() ? 0 : ms));

export function oyna(e: Element, kareler: Keyframe[], ayar: KeyframeAnimationOptions & { duration: number }) {
  const a = e.animate(kareler, {
    fill: "both", easing: "cubic-bezier(.2,.8,.2,1)", ...ayar,
    duration: az() ? 1 : ayar.duration, delay: az() ? 0 : ayar.delay,
  });
  // Öğe sayfadan kalkarsa animasyon iptal olur; bu bir hata değildir.
  return a.finished.then(() => undefined, () => undefined);
}

export function sahneHareketi(kok: HTMLElement) {
  const p = <T extends Element = HTMLElement>(ad: string) => kok.querySelector<T>(`[data-p="${ad}"]`)!;
  const kagit = () => p("kagit");
  const varsa = (ad: string, kareler: Keyframe[], ayar: KeyframeAnimationOptions & { duration: number }) => {
    const e = kok.querySelector(`[data-p="${ad}"]`);
    return e ? oyna(e, kareler, ayar) : Promise.resolve();
  };

  async function kaseBas(ad: string) {
    await oyna(p(ad), [{ opacity: 0, scale: 2.3, translate: "10px -70px" }, { opacity: 1, scale: 1, translate: "0 0" }], { duration: 190, easing: "cubic-bezier(.7,0,1,.6)" });
    void oyna(kagit(), [
      { translate: "0 0", scale: 1 }, { translate: "0 5px", scale: 0.992, offset: 0.25 },
      { translate: "0 -1px", scale: 1, offset: 0.65 }, { translate: "0 0", scale: 1 },
    ], { duration: 280, fill: "none" });
  }

  return {
    /** Yazılan adın imzasını çizer. */
    async imzala(ad: string) {
      const yol = p<SVGPathElement>("imza");
      yol.getAnimations().forEach((a) => a.cancel());
      yol.setAttribute("d", imzaYolu(ad.trim().toLowerCase()));
      const u = yol.getTotalLength();
      yol.style.strokeDasharray = String(u);
      await oyna(yol, [{ strokeDashoffset: u }, { strokeDashoffset: 0 }], { duration: 720, easing: "cubic-bezier(.5,.1,.4,1)" });
      await bekle(90);
    },
    async imzayiSil() {
      const yol = p<SVGPathElement>("imza");
      await oyna(yol, [{ opacity: 1 }, { opacity: 0 }], { duration: 250 });
      yol.getAnimations().forEach((a) => a.cancel());
      yol.removeAttribute("d");
    },
    /** Kırmızı "YANLIŞ ŞİFRE" kaşesi; `yazi` kaşe basılınca çağrılır. */
    async yanlis(yazi: () => void) {
      const yol = p<SVGPathElement>("imza");
      void oyna(yol, [{ opacity: 1 }, { opacity: 0.3 }], { duration: 160, delay: 120 });
      await kaseBas("yanlis");
      yazi();
      await bekle(850);
      void oyna(p("yanlis"), [{ opacity: 1 }, { opacity: 0 }], { duration: 350 });
      await oyna(yol, [{ opacity: 0.3 }, { opacity: 0 }], { duration: 350 });
      yol.getAnimations().forEach((a) => a.cancel());
      yol.removeAttribute("d");
    },
    /** Mavi giriş kaşesi, sonra kâğıt kırmızı çizginin gittiği yöne, sağ üste çıkar. */
    async onaylaVeUcur() {
      await kaseBas("onay");
      await bekle(430);
      void varsa("sekmeler", [{ opacity: 1 }, { opacity: 0 }], { duration: 200 });
      void oyna(p("y1"), [{}, { translate: "40px 110vh", rotate: "16deg" }], { duration: 650, easing: "cubic-bezier(.6,0,.9,.5)" });
      void oyna(p("y2"), [{}, { translate: "-30px 110vh", rotate: "-12deg" }], { duration: 650, delay: 50, easing: "cubic-bezier(.6,0,.9,.5)" });
      await oyna(kagit(), [
        { translate: "0 0", rotate: "0deg" }, { translate: "-14px 18px", rotate: "-3deg", offset: 0.25 },
        { translate: "70vw -120vh", rotate: "14deg" },
      ], { duration: 760, easing: "cubic-bezier(.5,0,.7,.4)" });
    },
    /** Kâğıdı arkasına çevirir; `degistir` kâğıt yan durduğu anda çağrılır. */
    async cevir(arkaya: boolean, degistir: () => void) {
      const k = kagit(), y = arkaya ? -1 : 1;
      const aci = (d: number) => ({ transform: `perspective(1500px) rotateY(${d}deg)` });
      await oyna(k, [aci(0), aci(y * 90)], { duration: 230, easing: "ease-in", id: "cevir" });
      degistir();
      await oyna(k, [aci(-y * 90), aci(0)], { duration: 300, easing: "ease-out", id: "cevir" });
      k.getAnimations().forEach((a) => a.id === "cevir" && a.cancel());
    },
    /** Kâğıt katlanıp zarfa girer, zarf uçar. `kapat` kâğıt katlanmış hale geçince çağrılır. */
    async zarfla(kapat: () => void) {
      const katli = p("katli"), z = p("zarf"), o = p("zarf-on"), kapak = p("kapak");
      const [, alt, ust] = [...katli.children];
      void varsa("sekmeler", [{ opacity: 1 }, { opacity: 0 }], { duration: 200 });
      for (const y of ["y1", "y2"]) void oyna(p(y), [{ opacity: 1 }, { opacity: 0 }], { duration: 350 });
      katli.style.display = "block";
      kapat();
      void oyna(alt, [{ transform: "rotateX(0)" }, { transform: "rotateX(179deg)" }], { duration: 340, easing: "ease-in-out" });
      await bekle(200);
      await oyna(ust, [{ transform: "rotateX(0)" }, { transform: "rotateX(-179deg)" }], { duration: 340, easing: "ease-in-out" });
      z.style.display = o.style.display = "block";
      kapak.style.opacity = "0";
      const gel: Keyframe[] = [{ translate: "0 70vh" }, { translate: "0 60px" }];
      void oyna(z, gel, { duration: 420 });
      await oyna(o, gel, { duration: 420 });
      await oyna(kagit(), [{ translate: "0 0", scale: 1 }, { translate: "0 -110px", scale: 0.9, offset: 0.45 }, { translate: "0 74px", scale: 0.9 }], { duration: 620, easing: "cubic-bezier(.4,0,.3,1)" });
      katli.style.visibility = "hidden";
      kapak.style.opacity = "1";
      await oyna(kapak, [{ transform: "perspective(900px) rotateX(178deg)" }, { transform: "perspective(900px) rotateX(0)" }], { duration: 300, easing: "ease-in" });
      await bekle(160);
      const uc: Keyframe[] = [{ translate: "0 60px", rotate: "0deg" }, { translate: "-16px 78px", rotate: "-4deg", offset: 0.25 }, { translate: "70vw -110vh", rotate: "12deg" }];
      const ayar = { duration: 720, easing: "cubic-bezier(.5,0,.7,.4)" };
      void oyna(z, uc, ayar);
      await oyna(o, uc, ayar);
    },
  };
}

/** Esinti: kâğıtlar hafif hafif oynar, fareyi izler. Yazarken ve kâğıt işlem görürken durulur. */
export function esintiBaslat(kok: HTMLElement, mesgul: () => boolean) {
  if (az()) return () => undefined;
  const p = (ad: string) => kok.querySelector<HTMLElement>(`[data-p="${ad}"]`)!;
  const e = p("esinti"), y1 = p("y1"), y2 = p("y2"), soz = p("soz"), kagit = p("kagit");
  let guc = 0, fx = 0, fy = 0, hx = 0, hy = 0, sira = 0;
  const fare = (o: PointerEvent) => { hx = (o.clientX / innerWidth) * 2 - 1; hy = (o.clientY / innerHeight) * 2 - 1; };
  if (matchMedia("(hover: hover)").matches) addEventListener("pointermove", fare);
  const don = (ms: number) => {
    const t = ms / 1000;
    const dur = mesgul() || kagit.contains(document.activeElement);
    guc += ((dur ? 0 : 1) - guc) * 0.05; fx += (hx - fx) * 0.05; fy += (hy - fy) * 0.05;
    const es = guc * (0.7 + 0.3 * Math.sin(t * 0.37));
    e.style.transform = `translate(${fx * 4 * guc}px,${(fy * 3 + Math.sin(t * 0.9) * 3) * guc}px) rotate(${(Math.sin(t * 0.7) * 0.5 + fx * 0.35) * es}deg)`;
    y2.style.transform = `translate(${-fx * 5 * guc}px,${Math.sin(t * 0.8 + 1) * 4 * guc}px) rotate(${Math.sin(t * 0.62 + 1.4) * 1.1 * es}deg)`;
    y1.style.transform = `translate(${-fx * 9 * guc}px,${Math.sin(t * 0.7 + 2) * 5 * guc}px) rotate(${Math.sin(t * 0.5 + 2.6) * 1.6 * es}deg)`;
    soz.style.transform = `translate(${-fx * 5}px,${-fy * 3}px)`;
    sira = requestAnimationFrame(don);
  };
  sira = requestAnimationFrame(don);
  return () => { cancelAnimationFrame(sira); removeEventListener("pointermove", fare); };
}
