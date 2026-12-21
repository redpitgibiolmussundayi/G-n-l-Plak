// Gönül Plak ses işleyicisi (C arayüzü). Web sürümündeki efekt zincirinin birebir karşılığı + Signalsmith Stretch.
#pragma once
#include <stdint.h>
#include <stdbool.h>
#ifdef __cplusplus
extern "C" {
#endif
typedef struct GPDSP GPDSP;
typedef struct {
  float rate, semi; bool formant, autoPitch;
  float eq[10]; bool eqOn; bool preOn; float pre;
  int rvbType; bool rvbOn; float rvbMix;            // 0 oda 1 gazino 2 hamam 3 konser
  bool echoOn; float echoTime, echoFb, echoMix;
  bool tapeOn; float tapeWow, tapeHiss;
  bool vinylOn; float vinyl; bool radioOn; bool d8On; float d8Speed;
  bool karaokeOn; float karaoke; float rain; bool night; float normDb; float xfade;
} GPParams;
#define GP_BLOCK 512
GPDSP *gp_create(void);
void gp_destroy(GPDSP *);
// --- üretici iş parçacığı ---
void gp_open(GPDSP *, double sampleRate, double frames);   // yeni şarkı
void gp_seek(GPDSP *, double frame);                       // yeni konum (tamponu boşaltır)
void gp_params(GPDSP *, const GPParams *);                 // true dönerse giriş konumu değişti
int64_t gp_input_pos(GPDSP *);                             // sıradaki bloğun okunacağı kaynak karesi (negatif olabilir)
int gp_need(GPDSP *);                                      // bu blok için kaç kare gerekiyor
bool gp_room(GPDSP *);
void gp_process(GPDSP *, const float *l, const float *r, int n);
// --- ses iş parçacığı ---
void gp_render(GPDSP *, float *l, float *r, int n);
// --- her yerden ---
void gp_set_playing(GPDSP *, bool);
void gp_set_duck(GPDSP *, float);
double gp_pos(GPDSP *);                                    // duyulan yerin kaynak karesi
bool gp_ended(GPDSP *);
void gp_levels(GPDSP *, float out[4]);
#ifdef __cplusplus
}
#endif
