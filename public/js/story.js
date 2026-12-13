// 6-Chapter Campaign Definitions faithfully following the full story arc
export const CHAPTERS = [
  {
    id: 1,
    code: 'BÖLÜM 1',
    title: 'Dünyadan Kaçış',
    subtitle: 'Robot ordusu dünyayı işgal etti. Eski gemiye ulaş ve uzaya kaç!',
    startEnv: 'earth_ruins',
    startMode: 'foot',
    introRadio: {
      speaker: 'TİLKİ PİLOT',
      text: 'Herkes dünyayı terk etti... Çok güçlü robot ordusu her yeri sardı! Elektrik tabancamla yolu açıp pistteki eski uzay gemisine ulaşmalıyım!'
    }
  },
  {
    id: 2,
    code: 'BÖLÜM 2',
    title: 'Uzay Karargahı: Yeni Gemi',
    subtitle: 'Karargah hangarında yeni mavi-beyaz savaş gemini inşa et!',
    startEnv: 'space_hq',
    startMode: 'foot',
    introRadio: {
      speaker: 'KARARGAH SİSTEMİ',
      text: 'Uzay Karargahına hoş geldin pilot! Eski gemin artık uçamaz. Hangardaki 4 parçayı [E] tuşuyla monte ederek yeni mavi-beyaz savaş gemini inşa et!'
    }
  },
  {
    id: 3,
    code: 'BÖLÜM 3',
    title: 'İlk Saldırı ve Düşüş',
    subtitle: 'Yeni geminle robot filosuna saldır... ama sayıları çok fazla!',
    startEnv: 'earth_orbit',
    startMode: 'ship',
    introRadio: {
      speaker: 'TİLKİ PİLOT',
      text: 'Yeni gemim harika çalışıyor! Dünya yörüngesindeki robot filosuna saldırıya geçiyorum. [C] ile kokpit/dış kamera değiştirebilirim!'
    }
  },
  {
    id: 4,
    code: 'BÖLÜM 4',
    title: 'Yerde Çarpışma ve Kurtarılma',
    subtitle: 'Gemin patladı! Aşağıda elektrik tabancanla robotlara diren!',
    startEnv: 'earth_crash',
    startMode: 'foot',
    introRadio: {
      speaker: 'TİLKİ PİLOT',
      text: 'Gemim patladı ama sağ kurtuldum... Robotlar etrafımı sarıyor! Elektrikli tabancamla çarpışacağım, yardım gelene kadar dayanmalıyım!'
    }
  },
  {
    id: 5,
    code: 'BÖLÜM 5',
    title: 'Yeniden İnşa ve Dünyanın Fethi',
    subtitle: 'Gemini tekrar yap, yörüngeyi yar, şehir üstünde alçaktan uçarak robotları vur ve Dünya’yı fethet!',
    startEnv: 'space_hq_rebuild',
    startMode: 'foot',
    introRadio: {
      speaker: 'KURTARMA PİLOTU',
      text: 'Seni zamanında kurtardık dostum! Yaraların iyileşti. Hangarda aynı mavi-beyaz gemini tekrar kur; Dünya kolay düşmeyecek, önce yörüngeyi sonra şehir üstünde alçak uçuşla robot ordusunu temizle!'
    }
  },
  {
    id: 6,
    code: 'BÖLÜM 6',
    title: 'Uzay Komutanı vs Uzay Korsanları',
    subtitle: 'Uzay Karargahının Komutanı oldun! Uzay korsanı kötü robot birliklerini yok et!',
    startEnv: 'deep_space_pirates',
    startMode: 'ship',
    introRadio: {
      speaker: 'KOMUTAN TİLKİ',
      text: 'Dünya artık özgür! Uzaya olan merakım beni tekrar karargaha getirdi ve artık KOMUTAN oldum. Dikkat: Uzay korsanı kötü robot birlikleri yaklaşıyor!'
    }
  }
];
