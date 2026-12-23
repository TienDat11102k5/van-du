package repository

import (
	"context"
	"sort"
	"strings"
	"sync"
	"unicode"

	"github.com/vandu/api/internal/domain"
)

// MemoryStore is a concurrency-safe in-memory repository implementation
// suitable for local development and tests. Swap for a PostgreSQL repository
// using migrations/001_init.sql without changing services or handlers.
type MemoryStore struct {
	mu           sync.RWMutex
	destinations []domain.Destination
	inquiries    []domain.TravelInquiry
}

func NewMemoryStore() *MemoryStore {
	return &MemoryStore{
		destinations: SeedDestinations(),
		inquiries:    make([]domain.TravelInquiry, 0),
	}
}

func (s *MemoryStore) Destinations() DestinationRepository {
	return &memoryDestinationRepo{store: s}
}

func (s *MemoryStore) Inquiries() InquiryRepository {
	return &memoryInquiryRepo{store: s}
}

type memoryDestinationRepo struct {
	store *MemoryStore
}

func (r *memoryDestinationRepo) FindAll(_ context.Context, filter domain.DestinationFilter) ([]domain.Destination, error) {
	r.store.mu.RLock()
	defer r.store.mu.RUnlock()

	query := normalizeVietnamese(filter.Q)
	result := make([]domain.Destination, 0, len(r.store.destinations))

	for _, item := range r.store.destinations {
		if filter.Region != "" && item.Region != filter.Region {
			continue
		}
		if filter.Difficulty != "" && item.Difficulty != filter.Difficulty {
			continue
		}
		if query != "" {
			parts := make([]string, 0, 6+len(item.Highlights))
			parts = append(parts,
				item.Name,
				item.Province,
				item.RegionLabel,
				item.DifficultyLabel,
				item.Tagline,
				item.Summary,
			)
			parts = append(parts, item.Highlights...)
			searchable := normalizeVietnamese(strings.Join(parts, " "))
			if !strings.Contains(searchable, query) {
				continue
			}
		}
		result = append(result, cloneDestination(item))
	}

	return result, nil
}

func (r *memoryDestinationRepo) FindBySlug(_ context.Context, slug string) (*domain.Destination, error) {
	r.store.mu.RLock()
	defer r.store.mu.RUnlock()

	normalized := strings.ToLower(strings.TrimSpace(slug))
	for _, item := range r.store.destinations {
		if item.Slug == normalized {
			cloned := cloneDestination(item)
			return &cloned, nil
		}
	}
	return nil, nil
}

type memoryInquiryRepo struct {
	store *MemoryStore
}

func (r *memoryInquiryRepo) FindAll(_ context.Context) ([]domain.TravelInquiry, error) {
	r.store.mu.RLock()
	defer r.store.mu.RUnlock()

	out := make([]domain.TravelInquiry, len(r.store.inquiries))
	copy(out, r.store.inquiries)
	sort.Slice(out, func(i, j int) bool {
		return out[i].CreatedAt > out[j].CreatedAt
	})
	return out, nil
}

func (r *memoryInquiryRepo) FindByReferenceCode(_ context.Context, referenceCode string) (*domain.TravelInquiry, error) {
	r.store.mu.RLock()
	defer r.store.mu.RUnlock()

	for _, item := range r.store.inquiries {
		if item.ReferenceCode == referenceCode {
			cloned := item
			return &cloned, nil
		}
	}
	return nil, nil
}

func (r *memoryInquiryRepo) Create(_ context.Context, inquiry domain.TravelInquiry) (domain.TravelInquiry, error) {
	r.store.mu.Lock()
	defer r.store.mu.Unlock()

	r.store.inquiries = append(r.store.inquiries, inquiry)
	return inquiry, nil
}

func (r *memoryInquiryRepo) UpdateStatus(_ context.Context, id string, status domain.InquiryStatus) (*domain.TravelInquiry, error) {
	r.store.mu.Lock()
	defer r.store.mu.Unlock()

	for i := range r.store.inquiries {
		if r.store.inquiries[i].ID == id {
			r.store.inquiries[i].Status = status
			updated := r.store.inquiries[i]
			return &updated, nil
		}
	}
	return nil, ErrInquiryNotFound
}

func cloneDestination(src domain.Destination) domain.Destination {
	dst := src
	dst.Highlights = make([]string, len(src.Highlights))
	copy(dst.Highlights, src.Highlights)
	dst.Itinerary = make([]domain.ItineraryDay, len(src.Itinerary))
	copy(dst.Itinerary, src.Itinerary)
	return dst
}

// normalizeVietnamese folds Vietnamese accented characters (including đ/Đ)
// and strips combining marks using only the Go standard library.
func normalizeVietnamese(input string) string {
	trimmed := strings.TrimSpace(strings.ToLower(input))
	if trimmed == "" {
		return ""
	}

	var b strings.Builder
	b.Grow(len(trimmed))

	for _, r := range trimmed {
		if unicode.Is(unicode.Mn, r) {
			continue
		}
		b.WriteRune(foldVietnameseRune(unicode.ToLower(r)))
	}
	return b.String()
}

func foldVietnameseRune(r rune) rune {
	switch r {
	case 'à', 'á', 'ả', 'ã', 'ạ', 'ă', 'ằ', 'ắ', 'ẳ', 'ẵ', 'ặ', 'â', 'ầ', 'ấ', 'ẩ', 'ẫ', 'ậ':
		return 'a'
	case 'è', 'é', 'ẻ', 'ẽ', 'ẹ', 'ê', 'ề', 'ế', 'ể', 'ễ', 'ệ':
		return 'e'
	case 'ì', 'í', 'ỉ', 'ĩ', 'ị':
		return 'i'
	case 'ò', 'ó', 'ỏ', 'õ', 'ọ', 'ô', 'ồ', 'ố', 'ổ', 'ỗ', 'ộ', 'ơ', 'ờ', 'ớ', 'ở', 'ỡ', 'ợ':
		return 'o'
	case 'ù', 'ú', 'ủ', 'ũ', 'ụ', 'ư', 'ừ', 'ứ', 'ử', 'ữ', 'ự':
		return 'u'
	case 'ỳ', 'ý', 'ỷ', 'ỹ', 'ỵ':
		return 'y'
	case 'đ':
		return 'd'
	default:
		return r
	}
}

func SeedDestinations() []domain.Destination {
	return []domain.Destination{
		{
			Slug:            "ha-giang",
			Name:            "Hà Giang",
			Province:        "Hà Giang",
			Region:          domain.RegionTayBac,
			RegionLabel:     domain.RegionLabels[domain.RegionTayBac],
			Difficulty:      domain.DifficultyKhamPha,
			DifficultyLabel: domain.DifficultyLabels[domain.DifficultyKhamPha],
			Image:           "/images/hero-hagiang.jpg",
			ImageAspect:     "landscape",
			Coordinates:     "23.2754° N, 105.3635° E",
			Elevation:       "1.450 m",
			BestSeason:      "Tháng 9 – Tháng 11",
			DurationDays:    4,
			PriceFromVnd:    8900000,
			Tagline:         "Biển mây vắt ngang cao nguyên đá tai mèo và những khúc cua lặng gió.",
			Summary:         "Bốn ngày đi chậm qua Quản Bạ, Yên Minh, Đồng Văn và hẻm vực Tu Sản — nơi đá xám giữ nhiệt ngày và sương mỏng ôm lấy nếp nhà trình tường mỗi sáng sớm.",
			EditorialNote:   "Ở Hà Giang, vẻ đẹp không nằm ở việc chạy trọn cung đường trong thời gian ngắn nhất, mà ở khoảnh khắc dừng xe giữa lưng đèo lúc bình minh vừa hé, nghe tiếng gió lướt qua vạt tam giác mạch còn đẫm sương.",
			Highlights: []string{
				"Đón bình minh trên sống núi Mã Pí Lèng khi mây còn phủ kín lòng hẻm Tu Sản.",
				"Ở lại một đêm tại nhà trình tường của người Lô Lô Chải dưới chân cột cờ Lũng Cú.",
				"Chèo thuyền nhỏ đi chậm dọc dòng Nho Quế màu xanh ngọc khi vắng đoàn khách.",
				"Thưởng thức trà shan tuyết cổ thụ rang tay cùng phiên chợ vùng cao sáng sớm.",
			},
			Itinerary: []domain.ItineraryDay{
				{
					Day:       1,
					Title:     "Qua cổng trời lên miền đá xám",
					Summary:   "Rời trung tâm thành phố khi nắng chưa gắt, vượt dốc Bắc Sum đến Quản Bạ và dừng lại ở thung lũng thông Yên Minh để nghỉ đêm giữa khí trời se lạnh.",
					Highlight: "Hoàng hôn nhuộm bạc những triền núi đôi Cô Tiên và rừng thông Yên Minh.",
				},
				{
					Day:       2,
					Title:     "Dinh thự đá và bản làng dưới chân núi",
					Summary:   "Đi dọc cao nguyên đá Đồng Văn, ghé không gian kiến trúc Vương Chí Sình rồi tìm về Lô Lô Chải khi khói bếp bắt đầu vương trên mái ngói âm dương.",
					Highlight: "Bữa tối bên bếp củi ấm và câu chuyện bản địa tại nhà trình tường cổ.",
				},
				{
					Day:       3,
					Title:     "Mã Pí Lèng và mặt nước Nho Quế",
					Summary:   "Khởi hành từ sớm tinh mơ trước khi sương tan, thả bước men theo vách đá Mã Pí Lèng rồi xuống bến thuyền tận hưởng sự tĩnh lặng của hẻm vực Tu Sản.",
					Highlight: "Khoảng lặng giữa vách đá dựng đứng và làn nước xanh sâu của sông Nho Quế.",
				},
			},
		},
		{
			Slug:            "trang-an-ninh-binh",
			Name:            "Tràng An – Ninh Bình",
			Province:        "Ninh Bình",
			Region:          domain.RegionTayBac,
			RegionLabel:     domain.RegionLabels[domain.RegionTayBac],
			Difficulty:      domain.DifficultyVuaSuc,
			DifficultyLabel: domain.DifficultyLabels[domain.DifficultyVuaSuc],
			Image:           "/images/dest-ninhbinh.jpg",
			ImageAspect:     "portrait",
			Coordinates:     "20.2506° N, 105.9372° E",
			Elevation:       "45 m",
			BestSeason:      "Tháng 2 – Tháng 5",
			DurationDays:    3,
			PriceFromVnd:    5400000,
			Tagline:         "Mặt nước xanh trầm luồn qua những ngọn núi đá vôi chìm trong sương sớm.",
			Summary:         "Một nhịp đi vừa vặn giữa đò nan lặng tiếng, đường mòn ven đầm và những ngôi đền rêu phong nằm sâu trong thung lũng ngập nước của đất cố đô.",
			EditorialNote:   "Nếu ghé Tràng An đúng giờ xanh trước khi mặt trời lên cao, cả vùng núi đá vôi như thu mình vào một bức thủy mặc. Chỉ còn tiếng mái chèo khua nhẹ và mùi cỏ ướt bay dọc bờ lau.",
			Highlights: []string{
				"Xuống đò chuyến đầu tiên trong ngày khi mặt nước Tràng An còn phẳng như gương.",
				"Đạp xe chậm qua những con đường làng ven đồng lúa và chân núi Hoa Lư.",
				"Dạo bước trên triền đá Vân Long lúc chim rừng bay về tổ trong ráng chiều.",
				"Nghỉ đêm tại khu nhà vườn sát đầm sen với không gian hoàn toàn tách khỏi phố thị.",
			},
			Itinerary: []domain.ItineraryDay{
				{
					Day:       1,
					Title:     "Chiều muộn bên triền đầm Vân Long",
					Summary:   "Rời Hà Nội theo lối nhỏ tránh tuyến cao tốc đông đúc, nhận phòng sát chân núi đá vôi và thả bộ ra đầm ngập nước khi ánh chiều dịu xuống.",
					Highlight: "Khung cảnh tĩnh mịch của đầm Vân Long in bóng những vách đá xám.",
				},
				{
					Day:       2,
					Title:     "Giờ xanh trên dòng nước Tràng An",
					Summary:   "Bắt đầu chuyến đò riêng lúc sáng sớm đi qua những hang nước thấp và thung lũng kín, buổi chiều dành thời gian thong dong đạp xe quanh làng cổ Hoa Lư.",
					Highlight: "Ánh sáng sớm rọi qua cửa hang soi rõ thảm rong rêu dưới đáy nước trong.",
				},
				{
					Day:       3,
					Title:     "Đường núi Bích Động và vị trà cố đô",
					Summary:   "Dành buổi sáng tản bộ qua bậc đá rêu phong của Bích Động, ngồi uống trà dưới hiên nhà cổ trước khi thong thả quay về thành phố.",
					Highlight: "Sự yên ả của tam quan đá và hương sen thoảng trên gió đầu hạ.",
				},
			},
		},
		{
			Slug:            "da-lat",
			Name:            "Đà Lạt",
			Province:        "Lâm Đồng",
			Region:          domain.RegionCaoNguyen,
			RegionLabel:     domain.RegionLabels[domain.RegionCaoNguyen],
			Difficulty:      domain.DifficultyThuThai,
			DifficultyLabel: domain.DifficultyLabels[domain.DifficultyThuThai],
			Image:           "/images/dest-dalat.jpg",
			ImageAspect:     "portrait",
			Coordinates:     "11.9404° N, 108.4583° E",
			Elevation:       "1.500 m",
			BestSeason:      "Tháng 11 – Tháng 3",
			DurationDays:    3,
			PriceFromVnd:    5900000,
			Tagline:         "Những tầng đồi thông giăng sương nơi thời gian trôi chậm theo mùi nhựa rừng.",
			Summary:         "Hành trình lùi hẳn ra rìa phố, dành trọn ba ngày cho những con dốc yên tĩnh, vườn cà phê Arabica vùng Cầu Đất và những buổi sáng nghe sương nhỏ trên mái gỗ.",
			EditorialNote:   "Đà Lạt đẹp nhất khi ta không cố ghi nhớ thêm một quán cà phê mới nào. Chỉ cần một chiếc ghế gỗ hướng về thung lũng thông, sương mù tự biết cách kể hết câu chuyện của cao nguyên.",
			Highlights: []string{
				"Đi bộ thư thái dưới tán rừng thông già bên hồ Tuyền Lâm lúc sáng sớm.",
				"Gặp gỡ người trồng cà phê tại Cầu Đất và thử nếm từng mẻ rang thủ công.",
				"Đọc sách và nghe đĩa than trong biệt thự gỗ nhỏ nằm khuất sau đồi thông.",
				"Ngắm lớp mây mỏng trôi ngang sườn núi từ triền đồi không đông khách.",
			},
			Itinerary: []domain.ItineraryDay{
				{
					Day:       1,
					Title:     "Tìm về khoảng rừng ngoài rìa phố",
					Summary:   "Nhận phòng tại một căn nhà gỗ ven hồ, để lại lịch trình gấp gáp và dạo quanh con đường đất đỏ xuyên qua những vạt thông đang lên hương.",
					Highlight: "Ánh nắng xiên qua thân thông tạo thành từng dải sáng mỏng trên nền lá.",
				},
				{
					Day:       2,
					Title:     "Sương sớm Cầu Đất và hương cà phê mới rang",
					Summary:   "Đón bình minh trên đồi trà cũ rồi ghé thăm nông trại Arabica độ cao 1.650 m, chiều quay về thả lỏng với bữa tối rau củ mùa lạnh bên lò sưởi.",
					Highlight: "Tách cà phê nóng pha tay giữa biển sương mỏng giăng ngang triền dốc.",
				},
				{
					Day:       3,
					Title:     "Nhịp sáng chậm trước giờ rời cao nguyên",
					Summary:   "Ngồi yên bên mặt hồ lặng sóng, ghi lại vài dòng nhật ký hành trình và ghé vườn hoa mộc mạc ven đường trước khi ra sân bay.",
					Highlight: "Mặt hồ Tuyền Lâm phẳng lặng phản chiếu dải mây cuối cùng buổi sáng.",
				},
			},
		},
		{
			Slug:            "con-dao",
			Name:            "Côn Đảo",
			Province:        "Bà Rịa – Vũng Tàu",
			Region:          domain.RegionBienDao,
			RegionLabel:     domain.RegionLabels[domain.RegionBienDao],
			Difficulty:      domain.DifficultyThuThai,
			DifficultyLabel: domain.DifficultyLabels[domain.DifficultyThuThai],
			Image:           "/images/dest-condao.jpg",
			ImageAspect:     "landscape",
			Coordinates:     "8.6869° N, 106.6061° E",
			Elevation:       "12 m",
			BestSeason:      "Tháng 3 – Tháng 8",
			DurationDays:    3,
			PriceFromVnd:    9800000,
			Tagline:         "Vịnh nước ngọc bích nằm nép dưới những vách đá hoa cương đón gió biển lặng.",
			Summary:         "Một kỳ nghỉ chậm bên bờ biển nguyên sơ nhất phía Nam, cân bằng giữa nắng dịu cuối chiều, những rặng bàng cổ thụ và nhịp sinh thái rừng ngập mặn vùng vịnh.",
			EditorialNote:   "Điều giữ chân người ta lâu nhất ở Côn Đảo không hẳn là màu nước xanh trong, mà là cảm giác yên ả lạ thường khi cả con đường ven biển chỉ có tiếng sóng vỗ đều và bóng núi trải dài lúc hoàng hôn.",
			Highlights: []string{
				"Ngắm hoàng hôn trên vịnh Đầm Trầu và mũi Cá Mập từ dải đá hoa cương tự nhiên.",
				"Đi bộ xuyên rừng quốc gia Côn Đảo để đến bãi Ông Đụng hoàn toàn tĩnh lặng.",
				"Trải nghiệm lặn ngắm san hô cùng hướng dẫn viên bảo tồn tại vùng biển lặng.",
				"Dạo bước dưới hàng bàng cổ thụ dọc đường Tôn Đức Thắng lúc chiều muộn.",
			},
			Itinerary: []domain.ItineraryDay{
				{
					Day:       1,
					Title:     "Chiều gió biển và con đường ven mũi đá",
					Summary:   "Hạ cánh giữa màu xanh của núi và biển, nhận phòng hướng vịnh và chạy xe chậm qua cung đường ven biển đón ráng chiều đổ trên vách đá hoa cương.",
					Highlight: "Sắc vàng dịu trải dài trên mặt vịnh phẳng lặng trước khi tắt nắng.",
				},
				{
					Day:       2,
					Title:     "Từ tán rừng nguyên sinh ra tới rặng san hô",
					Summary:   "Buổi sáng đi bộ nhẹ dưới bóng cây rừng Côn Đảo để chạm tới bãi đá Ông Đụng, buổi chiều xuống thuyền ra vùng nước trong ngắm hệ sinh thái biển.",
					Highlight: "Làn nước ngọc bích trong vắt nơi ranh giới giữa rừng già và đại dương.",
				},
				{
					Day:       3,
					Title:     "Lắng nghe quá khứ và rời đảo trong yên ả",
					Summary:   "Dành sáng cuối đi bộ chậm qua những dãy tường vàng rêu phong, ngồi dưới tán bàng uống trà đá rồi thong thả ra sân bay Cỏ Ống.",
					Highlight: "Không khí tĩnh lặng và bóng nắng vỡ trên con đường ven biển buổi sớm.",
				},
			},
		},
		{
			Slug:            "phong-nha-son-doong",
			Name:            "Phong Nha – Sơn Đoòng",
			Province:        "Quảng Bình",
			Region:          domain.RegionMienTrung,
			RegionLabel:     domain.RegionLabels[domain.RegionMienTrung],
			Difficulty:      domain.DifficultyKhamPha,
			DifficultyLabel: domain.DifficultyLabels[domain.DifficultyKhamPha],
			Image:           "/images/dest-sondoong.jpg",
			ImageAspect:     "portrait",
			Coordinates:     "17.5906° N, 106.2833° E",
			Elevation:       "320 m",
			BestSeason:      "Tháng 2 – Tháng 7",
			DurationDays:    5,
			PriceFromVnd:    18500000,
			Tagline:         "Những dải nắng nguyên sơ xuyên qua hố sụt xuống thảm rêu cổ đại trong lòng núi.",
			Summary:         "Hành trình khám phá hệ thống hang động kỳ vĩ của di sản Phong Nha – Kẻ Bàng theo tiêu chuẩn an toàn nhỏ nhóm, nơi từng bước chân đều nhắc ta về sự nhỏ bé trước thiên nhiên.",
			EditorialNote:   "Đứng giữa vòm đá rộng đến mức sương mù tự cuộn thành mây, bạn sẽ hiểu vì sao ánh sáng lại mang trọng lượng. Một chùm nắng rơi thẳng xuống khu rừng ngầm đủ khiến cả nhóm lặng im hàng phút.",
			Highlights: []string{
				"Đi bộ xuyên rừng nguyên sinh Kẻ Bàng cùng đội ngũ chuyên gia hang động bản địa.",
				"Chạm vào khoảnh khắc tia nắng xuyên qua hố sụt rọi lên thảm dương xỉ cổ đại.",
				"Cắm trại qua đêm cạnh dòng suối ngầm trong không gian tuyệt đối yên tĩnh.",
				"Hoàn thiện hành trình với buổi tối phục hồi bên sông Son thanh bình.",
			},
			Itinerary: []domain.ItineraryDay{
				{
					Day:       1,
					Title:     "Gặp gỡ tại Phong Nha và chuẩn bị hành trang",
					Summary:   "Di chuyển về bờ sông Son, kiểm tra thiết bị an toàn, nghe giới thiệu chi tiết về địa chất karst và nghỉ sớm giữa tiếng gió thổi qua triền núi.",
					Highlight: "Sông Son xanh thẫm uốn mình dưới những rặng đá vôi mờ sương chiều.",
				},
				{
					Day:       2,
					Title:     "Xuyên rừng già vào cửa hang lớn",
					Summary:   "Bắt đầu chặng trekking qua lối mòn dưới tán cây cổ thụ và những khúc suối cạn mát lạnh để chạm ngưỡng cửa hang ngập đầy hơi sương mát.",
					Highlight: "Khoảnh khắc gió lạnh từ lòng hang thổi ra đối lập hẳn với rừng nhiệt đới.",
				},
				{
					Day:       3,
					Title:     "Chùm nắng giữa thảm rêu nguyên thủy",
					Summary:   "Tiến sâu theo lộ trình khảo sát để ngắm ánh sáng tự nhiên rọi thẳng xuống hố sụt và dựng trại giữa vòm đá bao la của vùng rừng ngầm.",
					Highlight: "Ánh sáng ban trưa rạch qua màn sương hang động như một sân khấu tự nhiên.",
				},
			},
		},
	}
}
