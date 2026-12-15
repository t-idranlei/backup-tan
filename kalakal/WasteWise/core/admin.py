from django.contrib import admin
from .models import Barangay, Household, Collection

@admin.register(Barangay)
class BarangayAdmin(admin.ModelAdmin):
    list_display = ['name', 'population', 'created_at']
    search_fields = ['name']
    list_filter = ['created_at']
    
@admin.register(Household)
class HouseholdAdmin(admin.ModelAdmin):
    list_display = ['resident_name', 'barangay', 'points', 'created_at']
    search_fields = ['resident_name', 'address']
    list_filter = ['barangay', 'created_at']
    
@admin.register(Collection)
class CollectionAdmin(admin.ModelAdmin):
    list_display = ['household', 'collector', 'date', 'waste_type', 'weight_kg']
    search_fields = ['household__resident_name', 'notes']
    list_filter = ['waste_type', 'date', 'collector']
    date_hierarchy = 'date'
