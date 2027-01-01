Unicode true
!include MUI2.nsh
!include FileFunc.nsh
!define AD "Dokuzuncu Gece"
!ifndef SURUM
  !define SURUM "0.0.0"
!endif
!define KAYIT "Software\Microsoft\Windows\CurrentVersion\Uninstall\DokuzuncuGece"
Name "${AD}"
OutFile "cikti/Dokuzuncu_Gece_Kurulum.exe"
InstallDir "$LOCALAPPDATA\Programs\Dokuzuncu Gece"
InstallDirRegKey HKCU "Software\DokuzuncuGece" "Yer"
RequestExecutionLevel user
SetCompressor lzma ; /SOLID olmaz: acilmis toplam 2 GB sinirini asiyor
SetCompressorDictSize 128
BrandingText "Dokuzuncu Gece ${SURUM}"
VIProductVersion "${SURUM}.0"
VIAddVersionKey /LANG=1055 "ProductName" "${AD}"
VIAddVersionKey /LANG=1055 "FileDescription" "${AD} Kurulumu"
VIAddVersionKey /LANG=1055 "FileVersion" "${SURUM}"
VIAddVersionKey /LANG=1055 "ProductVersion" "${SURUM}"
VIAddVersionKey /LANG=1055 "LegalCopyright" "Tüm hakları TAHALAYER GAME şirketine aittir."
!define MUI_ICON "ikon.ico"
!define MUI_UNICON "ikon.ico"
!define MUI_WELCOMEFINISHPAGE_BITMAP "yan.bmp"
!define MUI_UNWELCOMEFINISHPAGE_BITMAP "yan.bmp"
!define MUI_HEADERIMAGE
!define MUI_HEADERIMAGE_BITMAP "ust.bmp"
!define MUI_HEADERIMAGE_RIGHT
!define MUI_ABORTWARNING
!define MUI_WELCOMEPAGE_TITLE "Dokuzuncu Gece"
!define MUI_WELCOMEPAGE_TEXT "Elif ve Kerem Arman yeni evlerine taşındı. Dokuz gece sonra kasetler Başkomiser Selim'in masasındaydı.$\r$\n$\r$\nBu sihirbaz oyunu bilgisayarına kurar. Eski sürüm ve yamalar gerekmez, hepsi bu kurulumda.$\r$\n$\r$\nOyunda kan, karanlık, ani ses ve yanıp sönen ışık var. Işığa duyarlı epilepsisi olanlar oynamasın."
!define MUI_FINISHPAGE_TITLE "Kurulum bitti"
!define MUI_FINISHPAGE_TEXT "Kulaklığını tak, ışığı kapat."
!define MUI_FINISHPAGE_RUN "$INSTDIR\DokuzuncuGece.exe"
!define MUI_FINISHPAGE_RUN_TEXT "Oyunu şimdi aç"
!insertmacro MUI_PAGE_WELCOME
!define MUI_COMPONENTSPAGE_NODESC
!insertmacro MUI_PAGE_COMPONENTS
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "Turkish"
Section "Oyun (gerekli)" S1
  SectionIn RO
  ; oyun aciksa dosya2 degistirilemez
  dene:
  IfFileExists "$INSTDIR\DokuzuncuGece.exe" 0 yaz
  ClearErrors
  Delete "$INSTDIR\DokuzuncuGece.exe"
  IfErrors 0 yaz
  MessageBox MB_RETRYCANCEL|MB_ICONEXCLAMATION "Oyun şu an açık görünüyor. Kapatıp yeniden dene." /SD IDCANCEL IDRETRY dene
  Abort
  yaz:
  Delete "$INSTDIR\yama*.pck"
  SetOutPath "$INSTDIR"
  File "oyun/DokuzuncuGece.exe"
  File "oyun/DokuzuncuGece.pck"
  File "oyun/veri.pck"
  File "oyun/doku4k.pck"
  File "oyun/yama_*.pck" ; en yeni surum: kuran oyuncu dogrudan bununla baslar
  File "oyun/BENIOKU.txt"
  File "oyun/KAYNAKLAR.txt"
  File "oyun/KONTROL.bat"
  WriteUninstaller "$INSTDIR\Kaldir.exe"
  WriteRegStr HKCU "Software\DokuzuncuGece" "Yer" "$INSTDIR"
  WriteRegStr HKCU "${KAYIT}" "DisplayName" "${AD}"
  WriteRegStr HKCU "${KAYIT}" "DisplayVersion" "${SURUM}"
  WriteRegStr HKCU "${KAYIT}" "Publisher" "TAHALAYER GAME"
  WriteRegStr HKCU "${KAYIT}" "DisplayIcon" "$INSTDIR\DokuzuncuGece.exe"
  WriteRegStr HKCU "${KAYIT}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${KAYIT}" "UninstallString" '"$INSTDIR\Kaldir.exe"'
  WriteRegDWORD HKCU "${KAYIT}" "NoModify" 1
  WriteRegDWORD HKCU "${KAYIT}" "NoRepair" 1
  ${GetSize} "$INSTDIR" "/S=0K" $0 $1 $2
  IntFmt $0 "0x%08X" $0
  WriteRegDWORD HKCU "${KAYIT}" "EstimatedSize" "$0"
  CreateDirectory "$SMPROGRAMS\Dokuzuncu Gece"
  CreateShortCut "$SMPROGRAMS\Dokuzuncu Gece\Dokuzuncu Gece.lnk" "$INSTDIR\DokuzuncuGece.exe"
  CreateShortCut "$SMPROGRAMS\Dokuzuncu Gece\Oyunu kaldır.lnk" "$INSTDIR\Kaldir.exe"
SectionEnd
Section "Masaüstü kısayolu" S2
  CreateShortCut "$DESKTOP\Dokuzuncu Gece.lnk" "$INSTDIR\DokuzuncuGece.exe"
SectionEnd
Section "Uninstall"
  Delete "$INSTDIR\DokuzuncuGece.exe"
  Delete "$INSTDIR\DokuzuncuGece.pck"
  Delete "$INSTDIR\BENIOKU.txt"
  Delete "$INSTDIR\KAYNAKLAR.txt"
  Delete "$INSTDIR\KONTROL.bat"
  Delete "$INSTDIR\doku4k.pck"
  Delete "$INSTDIR\veri.pck"
  Delete "$INSTDIR\performans.txt"
  Delete "$INSTDIR\yama_*.pck"
  Delete "$INSTDIR\guncelleme.indir"
  Delete "$INSTDIR\guncelleme.indir.kim"
  Delete "$INSTDIR\Kaldir.exe"
  RMDir "$INSTDIR"
  Delete "$DESKTOP\Dokuzuncu Gece.lnk"
  Delete "$SMPROGRAMS\Dokuzuncu Gece\Dokuzuncu Gece.lnk"
  Delete "$SMPROGRAMS\Dokuzuncu Gece\Oyunu kaldır.lnk"
  RMDir "$SMPROGRAMS\Dokuzuncu Gece"
  DeleteRegKey HKCU "${KAYIT}"
  DeleteRegKey HKCU "Software\DokuzuncuGece"
SectionEnd
