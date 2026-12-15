from django.db import models
from django.contrib.auth.models import User
from django.utils import timezone

class Barangay(models.Model):
    
    name = models.CharField(max_length=100)
    address = models.TextField()
    lat = models.FloatField()
    lng = models.FloatField()
    population = models.IntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    
    def __str__(self):
        return self.name
    
    class Meta:
        verbose_name_plural = "Barangays"

class Household(models.Model):
    barangay = models.ForeignKey(Barangay, on_delete=models.CASCADE, related_name='households')
    resident_name = models.CharField(max_length=100)
    address = models.TextField()
    lat = models.FloatField()
    lng = models.FloatField()
    points = models.IntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    
    def __str__(self):
        return f"{self.resident_name} - {self.barangay.name}"
    
class Collection(models.Model):
    WASTE_TYPES = [
        ('plastic', 'Plastic'),
        ('paper', 'Paper'),
        ('glass', 'Glass'),
        ('ewaste', 'E-waste'),
        ('organic', 'Organic')
    ]
    
    household = models.ForeignKey(Household, on_delete=models.CASCADE, related_name='collections')
    collector = models.ForeignKey(User, on_delete=models.SET_NULL, null=True)
    waste_type = models.CharField(max_length=20, choices=WASTE_TYPES)
    weight_kg = models.FloatField()
    date = models.DateField(default=timezone.now)
    notes = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    def __str__(self):
        return f"{self.household.resident_name} - {self.weight_kg}kg {self.waste_type}"
    
    def save(self, *args, **kwargs):
        if not self.pk:
            self.household.points += int(self.weight_kg)
            self.household.save()
        super().save(*args, **kwargs)