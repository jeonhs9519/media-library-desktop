# HEIC·RAW 성능 검토

측정일: 2026-10-07

## 목적과 결정

사진·동영상 혼합 라이브러리에서 HEIC·RAW를 이번 확장 범위에 포함할 수 있는지 검토했습니다. HEIC 지원을 추가하고, RAW는 **내장 JPEG 우선, 없으면 전체 디코딩**하는 방식으로 진행하기로 합의했습니다. 상세 구현 범위는 [미디어 라이브러리 확장 계획](media-library-expansion.md#4-이미지-디코더와-다중-페이지-tiff)에 기록합니다.

이 측정은 디코더 후보의 별도 검토입니다. 앱의 의존성·소스에 디코더를 추가하거나 Electron 뷰어에 통합한 결과가 아닙니다.

## 측정 환경과 방법

- CPU: AMD Ryzen 5 5600X.
- 실행: headless Chrome 154.0.8037.98, 측정 구동 Node.js 24.13.1. 앱의 지원 Node.js 환경 및 실제 Electron 런타임과 구분합니다.
- 후보: `libheif-js 1.23.5`, `libraw-wasm 1.6.0`. 별도 임시 공간에 설치했고 프로젝트 package·lock은 변경하지 않았습니다.
- HEIC: 샘플당 4회 디코딩. WASM 초기화 약 74ms는 표의 디코딩 시간과 별도입니다.
- RAW: Sony ILME-FX30 ARW 약 31.8MB. 전체/절반 크기 디코딩 각 3회, 내장 JPEG 추출 및 대표 이미지 생성도 측정했습니다.
- RAW 대표 이미지 경로는 파일 열기 → 내장 JPEG 추출 → JPEG 디코딩·축소·JPEG 생성까지 포함합니다. 화면 첫 표시 시간은 아닙니다.

## 결과

| 대상 | 해상도 | 측정 범위 |
| --- | --- | --- |
| libheif 예제 HEIC | 1280×854 | 디코딩 77~147ms |
| heic2any 예제 HEIC | 1280×720 | 디코딩 50~62ms |
| iPhone 13 Pro Max HEIC | 3024×4032 | 디코딩 742~885ms |
| Nokia HEIF | 3456×4608 | 디코딩 1332~1352ms |
| Sony ARW 전체 디코딩 | 6240×4168 | 파일 열기 포함 약 3.05~3.11초 |
| Sony ARW 절반 크기 디코딩 | 3120×2084 | 파일 열기 포함 약 0.64~0.68초 |
| Sony ARW 내장 JPEG → 대표 이미지 | JPEG 6192×4128, 약 5MB | 전체 약 0.26~0.30초 |

RAW 파일 열기는 약 61~84ms, 내장 JPEG 추출은 약 9~11ms, JPEG 디코딩·대표 이미지 생성은 약 169~222ms였습니다. 절반 크기 디코딩은 비교용이며, 내장 JPEG가 없을 때 전체 디코딩하는 정책을 대체하지 않습니다.

## 샘플 출처

- [libheif example.heic](https://github.com/strukturag/libheif/blob/master/examples/example.heic)
- [heic2any demo/15.heic](https://github.com/alexcorvi/heic2any/blob/master/demo/15.heic)
- [iPhone HEIC](https://github.com/ianare/exif-samples/blob/master/heic/mobile/iphone_13_pro_max.HEIC)
- [Nokia HEIF](https://github.com/ianare/exif-samples/blob/master/heic/mobile/HMD_Nokia_8.3_5G.heif)
- [Sony ARW](https://github.com/ybouane/LibRaw-Wasm/blob/main/example-sony.ARW)

측정 시 사용한 공개 샘플 출처입니다. 파일·상위 branch의 이후 변경 가능성을 고려해 재측정 시 조건을 새로 기록합니다. 샘플과 임시 실행 도구를 저장소에 포함하지 않습니다.

## 해석과 후속 검증

- HEIC는 화소 수에 따라 비용이 커집니다. UI와 분리된 디코딩, 현재 항목 우선 처리, 동시 작업 제한이 필요합니다.
- RAW 전체 디코딩은 연속 이동마다 수행하기에 부담이 있으므로 내장 JPEG를 우선합니다. 내장 JPEG의 해상도·색감은 직접 현상 결과와 다를 수 있습니다.
- 디코딩된 픽셀만으로도 큰 메모리를 사용합니다. 약 1600만 화소 RGBA는 약 61MiB이며, 디코더의 작업 버퍼·복사·브라우저 메모리는 별도입니다. 실제 최고 메모리 사용량은 이번 검토에서 측정하지 않았습니다.
- 파일 읽기/ZIP 압축 해제·IPC·UI 반영·첫 animation frame까지 포함한 앱 통합 수치로 일반화하지 않습니다. 운영체제 파일 캐시를 비운 cold disk 측정도 아닙니다.
- RAW 샘플은 한 기종입니다. 내장 JPEG가 없는 RAW, 다른 카메라·확장자, 손상 파일, TIFF 페이지, 실제 Electron과 Windows 패키징을 구현 단계에서 확인해야 합니다.
- 구현 시 후보 버전·라이선스·배포 방식·초기화 비용·취소·자원 해제를 다시 확인합니다. 이 문서만으로 모든 HEIC·RAW 변형의 지원을 보장하지 않습니다.
