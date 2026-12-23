package domain

type Region string

const (
	RegionTayBac    Region = "tay-bac"
	RegionMienTrung Region = "mien-trung"
	RegionCaoNguyen Region = "cao-nguyen"
	RegionBienDao   Region = "bien-dao"
)

type Difficulty string

const (
	DifficultyThuThai Difficulty = "thu-thai"
	DifficultyVuaSuc  Difficulty = "vua-suc"
	DifficultyKhamPha Difficulty = "kham-pha"
)

type InquiryStatus string

const (
	InquiryStatusNew       InquiryStatus = "new"
	InquiryStatusReviewing InquiryStatus = "reviewing"
	InquiryStatusConfirmed InquiryStatus = "confirmed"
)

var RegionLabels = map[Region]string{
	RegionTayBac:    "Bắc Bộ & Vùng Cao",
	RegionMienTrung: "Miền Trung",
	RegionCaoNguyen: "Cao Nguyên",
	RegionBienDao:   "Biển Đảo",
}

var DifficultyLabels = map[Difficulty]string{
	DifficultyThuThai: "Thư thái",
	DifficultyVuaSuc:  "Vừa sức",
	DifficultyKhamPha: "Khám phá",
}

func ValidRegions() []string {
	return []string{
		string(RegionTayBac),
		string(RegionMienTrung),
		string(RegionCaoNguyen),
		string(RegionBienDao),
	}
}

func ValidDifficulties() []string {
	return []string{
		string(DifficultyThuThai),
		string(DifficultyVuaSuc),
		string(DifficultyKhamPha),
	}
}

func ValidInquiryStatuses() []string {
	return []string{
		string(InquiryStatusNew),
		string(InquiryStatusReviewing),
		string(InquiryStatusConfirmed),
	}
}

func ParseInquiryStatus(raw string) (InquiryStatus, bool) {
	switch InquiryStatus(raw) {
	case InquiryStatusNew, InquiryStatusReviewing, InquiryStatusConfirmed:
		return InquiryStatus(raw), true
	default:
		return "", false
	}
}

func ParseRegion(raw string) (Region, bool) {
	r := Region(raw)
	_, ok := RegionLabels[r]
	return r, ok
}

func ParseDifficulty(raw string) (Difficulty, bool) {
	d := Difficulty(raw)
	_, ok := DifficultyLabels[d]
	return d, ok
}

type ItineraryDay struct {
	Day       int    `json:"day"`
	Title     string `json:"title"`
	Summary   string `json:"summary"`
	Highlight string `json:"highlight"`
}

type Destination struct {
	Slug            string         `json:"slug"`
	Name            string         `json:"name"`
	Province        string         `json:"province"`
	Region          Region         `json:"region"`
	RegionLabel     string         `json:"regionLabel"`
	Difficulty      Difficulty     `json:"difficulty"`
	DifficultyLabel string         `json:"difficultyLabel"`
	Image           string         `json:"image"`
	ImageAspect     string         `json:"imageAspect"`
	Coordinates     string         `json:"coordinates"`
	Elevation       string         `json:"elevation"`
	BestSeason      string         `json:"bestSeason"`
	DurationDays    int            `json:"durationDays"`
	PriceFromVnd    int            `json:"priceFromVnd"`
	Tagline         string         `json:"tagline"`
	Summary         string         `json:"summary"`
	EditorialNote   string         `json:"editorialNote"`
	Highlights      []string       `json:"highlights"`
	Itinerary       []ItineraryDay `json:"itinerary"`
}

type DestinationFilter struct {
	Region     Region     `json:"region,omitempty"`
	Difficulty Difficulty `json:"difficulty,omitempty"`
	Q          string     `json:"q,omitempty"`
}

type TravelInquiry struct {
	ID              string        `json:"id"`
	ReferenceCode   string        `json:"referenceCode"`
	FullName        string        `json:"fullName"`
	Email           string        `json:"email"`
	Phone           string        `json:"phone"`
	DestinationSlug string        `json:"destinationSlug"`
	PreferredMonth  string        `json:"preferredMonth"`
	Travelers       int           `json:"travelers"`
	Note            string        `json:"note,omitempty"`
	Status          InquiryStatus `json:"status"`
	CreatedAt       string        `json:"createdAt"`
}

type CreateInquiryInput struct {
	FullName        string `json:"fullName"`
	Email           string `json:"email"`
	Phone           string `json:"phone"`
	DestinationSlug string `json:"destinationSlug"`
	PreferredMonth  string `json:"preferredMonth"`
	Travelers       int    `json:"travelers"`
	Note            string `json:"note,omitempty"`
}

type UpdateInquiryStatusInput struct {
	Status string `json:"status"`
}

type APIResponse[T any] struct {
	Success     bool                `json:"success"`
	Data        *T                  `json:"data,omitempty"`
	Error       string              `json:"error,omitempty"`
	FieldErrors map[string][]string `json:"fieldErrors,omitempty"`
	Meta        map[string]any      `json:"meta,omitempty"`
}

type HealthData struct {
	Status    string `json:"status"`
	Service   string `json:"service"`
	Storage   string `json:"storage,omitempty"`
	Timestamp string `json:"timestamp"`
}
